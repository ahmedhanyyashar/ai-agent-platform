# Infrastructure

Terraform for one Google Cloud project per environment. Variables live in `environments/<name>.tfvars`; staging is `environments/staging.tfvars`.

`project_id`, `github_repository`, `web_image` and `backend_image` have no default and are not in the tfvars file; supply them at plan time with `-var` or `TF_VAR_<name>`. Images are given by digest or tag of a build the deploy workflow pushed, never `latest`.

Run order, from this directory:

1. `terraform init`
2. `terraform plan -var-file=environments/staging.tfvars` with the four variables above
3. `terraform apply` with the same arguments
4. Add a value to each secret named in `configuration_secrets` (Terraform creates the secrets empty and never holds a value).
5. Create the database login the application uses and store its connection string in `DATABASE_URL`; the application connects with a password (`pg` pool), so this login is made outside Terraform to keep the password out of state.

The gateway and worker service accepts only internal traffic and only the web service account may invoke it. The web service sends all its outbound traffic through the VPC, because a call to an internal-only service is accepted only from inside the VPC.

## Cost and what the staging design gives up

Staging is a lean demo design: Cloud SQL `db-f1-micro` (0.6 GiB, shared core), `ZONAL`, 10 GiB SSD (autoresize limit 20), point-in-time recovery off, 7 automated backups; web at zero minimum instances; the gateway and worker service at one running instance with CPU always allocated (`cpu_idle = false`, 1 vCPU, 512 MiB, maximum 1 instance); the registry keeps 5 images. Prices are from the Google Cloud pricing pages read on 2026-12-10, in USD, for 730 h a month in europe-west1, before the Cloud Run free tier; Cloud Run instance-based prices were read on 2026-12-17 from https://cloud.google.com/run/pricing (tier 1 regions, services with instance-based billing: 0.000018 per vCPU-second, 0.000002 per GiB-second).

| Case                                                                                   | Idle per month | Demo month (60 active hours per service, 100k requests) |
| -------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------- |
| Database stopped (`NEVER`), web and backend at zero: cheapest, no scheduler            | 2.7            | 12.4 with the database running 60 h                     |
| Database always on (`database_activation_policy = "ALWAYS"`, default), backend at zero | 10.4           | 19.4                                                    |
| Deployed design: database always on, backend one instance, CPU always allocated        | 60.3           | 63.8                                                    |

The base is 2.7 idle: storage 1.70, backups 0.24, registry 0.10, key 0.06, secrets 0.48. A running `db-f1-micro` adds 7.67 (0.63 for 60 hours). The backend's always-allocated instance adds 49.9 (2,628,000 s at 0.000018 per vCPU-second plus 0.5 GiB at 0.000002 per GiB-second, 0.000019 per second), whether or not requests arrive. In a demo month the same instance replaces about 5.5 of request-based active time (216,000 s at 0.0000252), so the demo column is 19.4 + 49.9 - 5.5 = 63.8. The demo column of the first rows adds Cloud Run active time of about 9.3 and 0.2 for registry and key.

The deployed design is the last row: about 60 a month idle and 64 in a demo month, because the scheduler tick needs CPU between requests. The cheaper rows leave a due scheduled run unanswered until a request wakes the backend (below). Owner decision by default; switch trigger: the owner prefers a cheaper stack, then set `min_instance_count = 0` and `cpu_idle = true` in [cloud-run.tf](cloud-run.tf) and use the second row (10.4 idle, 19.4 demo).

What it gives up: no high availability and no SLA (shared core is for test and development), 0.6 GiB of memory, no point-in-time recovery (restore only to a daily backup), a cold start on the first web request, and a database stopped with `NEVER` must be set back to `ALWAYS` and applied before a demo. A stopped database still bills storage.

### Scheduled runs and the zero minimum

The gateway and the worker run in one container (the last line of the `Dockerfile` starts `dist/worker/main.mjs` in the background and the gateway in front). The worker starts `schedulerLoop` ([src/worker/main.ts](../../src/worker/main.ts) lines 40-48), which calls `tick(db)` every 15 s ([src/worker/scheduler-loop.ts](../../src/worker/scheduler-loop.ts) lines 23-28 and 43) and also drains the run queue (`workRuns`, main.ts lines 49-72). Only that loop answers a due schedule, so the backend keeps one instance with always-allocated CPU (`cpu_idle = false`, minimum and maximum 1 instance); at zero instances a scheduled run would wait until a request wakes the backend, then start late.

A stopped or unreachable database fails each tick. The loop logs the first failure of an outage once, doubles its wait from 15 s up to 2 minutes while ticks fail, and logs once when a tick succeeds again.

### Checks for `db-f1-micro`

- `POSTGRES_18` on `db-f1-micro`: the Cloud SQL version page (https://cloud.google.com/sql/docs/postgres/db-versions, read 2026-12-17) lists PostgreSQL 18 (18.6) as the default version and states no tier restriction; the instance-creation page (https://cloud.google.com/sql/docs/postgres/create-instance) offers `db-f1-micro` as a shared-core `--tier` for any version. No page excludes the pair, so `database_version` stays `POSTGRES_18` (the CI database is `postgres:18-alpine`, so the migrations and drivers are tested on 18). Not applied: the first `terraform apply` is the proof; if it refuses, use the nearest version the error lists that CI also runs.
- Connections: the Cloud SQL flags page (https://cloud.google.com/sql/docs/postgres/flags, `max_connections`, read 2026-12-17) gives a default of 25 for an instance of about 0.5 GB memory, which is `db-f1-micro`; PostgreSQL keeps 3 of them for superusers (server default, not from that page), leaving 22. Each process holds at most `DATABASE_POOL_MAX` (default 3; [client.ts](../../src/lib/data-access/client.ts)); the pg-boss queue in the worker and the web enqueue path run on that same pool, and only the installer in the migration step opens its own pg-boss pool, `JOB_QUEUE_POOL_MAX` (default 2, [jobs/index.ts](../../src/lib/jobs/index.ts)). Budget: worker 3 + gateway 3 (one backend instance) + web 3 instances x 3 = 15, and a migration 3 + 2 = 5 on top is 20, under 22. Raising either value or `backend_max_instances` / `web_max_instances` needs the sum re-checked against 22.

## Rehearsal

`pnpm infra:rehearse` applies and destroys this code on the Floci GCP emulator with `environments/emulator.tfvars` (deletion protection off, fake project values). It covers every planned resource except these, which the emulator cannot create and which stay in the code:

| Resource                                                                                                      | Reason                                                                              |
| ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `google_compute_global_address.database_range`, `google_service_networking_connection.database`               | the emulator refuses global addresses ("Invalid scope for addresses")               |
| `google_sql_database_instance.this`, `google_sql_database.application`                                        | they need the peering connection above                                              |
| `google_artifact_registry_repository.images`, `google_artifact_registry_repository_iam_member.deployer_push`  | Artifact Registry is not emulated                                                   |
| `google_cloud_run_v2_service.backend` and `.web`, and their `google_cloud_run_v2_service_iam_member` bindings | the emulator rejects Secret Manager references in service environments              |
| `google_kms_crypto_key_iam_member.web_encrypt` and `.backend_wrap`                                            | the emulator returns 404 for key IAM policies (open request floci-io/floci-gcp#782) |

The destroy step leaves `google_kms_crypto_key.envelope`, the key ring and `google_project_service.this` in place: the key has `prevent_destroy`, Google Cloud does not delete key rings, and destroying a project service destroys everything that depends on it.

A plan without `emulator_endpoint` (the real project) was not run: the provider asks for credentials. With `emulator_endpoint` null, `access_token` and every `*_custom_endpoint` argument are null, which the provider treats as unset; no plan verified this.

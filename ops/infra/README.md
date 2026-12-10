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

Staging is a lean demo design: Cloud SQL `db-f1-micro` (0.6 GiB, shared core), `ZONAL`, 10 GiB SSD (autoresize limit 20), point-in-time recovery off, 7 automated backups; web at zero minimum instances; the gateway and worker service at one minimum instance; the registry keeps 5 images. Prices are from the Google Cloud pricing pages read on 2026-12-10, in USD, for 730 h a month in europe-west1, before the Cloud Run free tier.

| Case                                                                                | Idle per month | Demo month (60 active hours per service, 100k requests) |
| ----------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------- |
| Database always on (`database_activation_policy = "ALWAYS"`, default): final design | 16.9           | 25.8                                                    |
| Database stopped (`NEVER`), backend still at one instance                           | 9.3            | 18.4 with the database running 60 h                     |
| Database stopped and both services at zero (not what the code sets)                 | 2.7            | 12.4                                                    |

The base is 2.7 idle: storage 1.70, backups 0.24, registry 0.10, key 0.06, secrets 0.48. A running `db-f1-micro` adds 7.67 (0.63 for 60 hours). The backend's minimum instance adds 6.57 (0.0000025 USD per second over 2,628,000 s) and about 6.0 in a demo month, since 60 hours are already billed as active. The demo column adds Cloud Run active time of about 9.3 and 0.2 for registry and key.

The final design is the first row: 16.9 a month idle and 25.8 in a demo month, so it is over 15 USD (about 6 USD less in a demo month if the Cloud Run free tier applies; not confirmed). Under 15 needs both services at zero and the database stopped, which leaves due scheduled runs unanswered (below).

What it gives up: no high availability and no SLA (shared core is for test and development), 0.6 GiB of memory, no point-in-time recovery (restore only to a daily backup), a cold start on the first web request, and a database stopped with `NEVER` must be set back to `ALWAYS` and applied before a demo. A stopped database still bills storage.

### Why the backend keeps one instance

The gateway and the worker run in one container (the last line of the `Dockerfile` starts `dist/worker/main.mjs` in the background and the gateway in front). The worker starts `schedulerLoop` ([src/worker/main.ts](../../src/worker/main.ts) lines 40-48), which calls `tick(db)` every 15 s ([src/worker/scheduler-loop.ts](../../src/worker/scheduler-loop.ts) lines 23-28 and 43) and also drains the run queue (`workRuns`, main.ts lines 49-72). Only that loop answers a due schedule, so at zero instances a scheduled run waits until a request wakes the backend. The minimum stays 1 on the backend only.

Two limits remain. CPU is request-billed (`cloud-run.tf` sets no `cpu_idle`), so Cloud Run may throttle the container between requests and slow the loop; always-allocated CPU would cost more and was not priced. A stopped database also leaves the loop with nothing to do: each tick fails and is logged.

### Checks for `db-f1-micro`

- `POSTGRES_18` on `db-f1-micro`: not verified. The pages read do not state supported versions per tier and no API call was made. Before the first apply, check the Cloud SQL tier list; if the tier refuses the version, set `database_version` in `environments/staging.tfvars` to one it lists.
- Connection pool against 0.6 GiB: likely too large, not measured. The `pg` pool in [src/lib/data-access/client.ts](../../src/lib/data-access/client.ts) sets no `max`, so it takes the library default of 10; pg-boss opens its own pool (library default 10, [src/lib/jobs/index.ts](../../src/lib/jobs/index.ts)). The worker holds up to 20 connections and the gateway 10 or more, per instance, with up to 3 backend instances. Cloud SQL derives `max_connections` from memory and a shared-core tier gets a small value (25 for `db-f1-micro` as documented; not re-read). Before a demo set a small `max` on the pool and on pg-boss, or set `backend_max_instances` to 1.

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

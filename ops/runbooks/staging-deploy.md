# Staging deploy

The workflow `.github/workflows/deploy-staging.yml` builds both images, applies migrations, deploys by digest and scans the endpoints. Run it from the Actions tab (`workflow_dispatch`).

## Preconditions

- The Google Cloud project exists and `ops/infra` is applied for staging, so the two services, the database, the registry and the Workload Identity Federation pool exist ([ops/infra/README.md](../infra/README.md)).
- The repository has a `staging` environment with these variables, taken from the Terraform outputs: `GCP_PROJECT_ID`, `GCP_REGION`, `GCP_REGISTRY` (the repository id in `registry`), `GCP_WORKLOAD_IDENTITY_PROVIDER` (`workload_identity_provider`), `GCP_DEPLOYER_SERVICE_ACCOUNT` (`deployer_service_account`). No key or secret is stored in GitHub.
- Every secret in `configuration_secrets` has a version, and `DATABASE_URL` holds the connection string of the application login.
- The workflow runs from the repository named in `github_repository`; the provider refuses any other.

## Expected output

1. Authentication succeeds without a key: the `google-github-actions/auth` step ends green and no credentials file is written.
2. Both images are pushed, and `WEB_IMAGE` and `BACKEND_IMAGE` are digests (`...@sha256:...`).
3. `staging-migrate` is created or updated and its execution ends with `migrations applied` in the job log.
4. `staging-backend` then `staging-web` deploy and each reports a serving revision.
5. The scan exits 0 with no output. It fails with `... answers over plain http` for a web address that serves http, and with `.../health answers from outside the private network` if the gateway answers a request from the runner.

A run with no code change applies no new migration: the migration step still ends with `migrations applied` and the database is unchanged.

## Why 403 and 404 count as private

Cloud Run answers a request that reaches an internal-only service from outside the network with 403 or 404, produced by its front end before the service sees the request. The scan therefore treats a refused connection, a timeout, 403 and 404 as private and fails on any 2xx. Each code has a test in `ops/pipeline/gates/gates.test.ts`. A gateway that were public and answered 404 on `/health` would pass; the gateway answers 200 there, so a public one fails.

## When a step fails

- Authentication refused: the repository or the provider pool does not match `github_repository`.
- Migration job cannot reach the database: the job must use the `staging-network` network and `staging-services` subnet, as the workflow sets.
- Scan reports the gateway: the backend service's ingress is not internal-only; fix it in `ops/infra/cloud-run.tf` and apply.

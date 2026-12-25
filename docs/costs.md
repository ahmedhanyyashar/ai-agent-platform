This estimate predates the always-on backend: it counts the backend for 60 active hours, while the staging design keeps one instance running all month. The current figures, about 60 USD a month idle and 64 in a demo month, are in [ops/infra](../ops/infra/README.md#cost-and-what-the-staging-design-gives-up).

<!-- tools-cost:start -->

## Monthly cost estimate

Provider gcp, region europe-west1, terraform input, 83 resources. Prices dated 2026-12-11. Amounts are USD per month.

| Resource                                                           | Item                                            | Kind  | USD/month |
| ------------------------------------------------------------------ | ----------------------------------------------- | ----- | --------: |
| google_sql_database_instance.this                                  | Cloud SQL db-f1-micro (shared core)             | fixed |      7.67 |
| google_cloud_run_v2_service.backend                                | Cloud Run active time (60 h) x 1 vCPU / 0.5 GiB | usage |      5.45 |
| google_cloud_run_v2_service.web                                    | Cloud Run active time (60 h) x 1 vCPU / 0.5 GiB | usage |      5.45 |
| google_sql_database_instance.this                                  | Cloud SQL storage 10 GB SSD                     | fixed |      1.70 |
| google_artifact_registry_repository.images                         | image storage (5 GB)                            | usage |      0.45 |
| google_sql_database_instance.this                                  | Cloud SQL backups (5 GB)                        | usage |      0.40 |
| google_kms_crypto_key.envelope                                     | KMS key, 1 active version(s)                    | fixed |      0.06 |
| google_cloud_run_v2_service.backend                                | Cloud Run requests (0.1M)                       | usage |      0.04 |
| google_cloud_run_v2_service.web                                    | Cloud Run requests (0.1M)                       | usage |      0.04 |
| google_secret_manager_secret.configuration["ALLOWED_IDENTITIES"]   | secret versions (1; first 6 per project free)   | fixed |      0.03 |
| google_secret_manager_secret.configuration["AUTH_PROVIDERS"]       | secret versions (1; first 6 per project free)   | fixed |      0.03 |
| google_secret_manager_secret.configuration["DATABASE_URL"]         | secret versions (1; first 6 per project free)   | fixed |      0.03 |
| google_secret_manager_secret.configuration["GITHUB_CLIENT_ID"]     | secret versions (1; first 6 per project free)   | fixed |      0.03 |
| google_secret_manager_secret.configuration["GITHUB_CLIENT_SECRET"] | secret versions (1; first 6 per project free)   | fixed |      0.03 |
| google_secret_manager_secret.configuration["MODEL_API_KEY"]        | secret versions (1; first 6 per project free)   | fixed |      0.03 |
| google_secret_manager_secret.configuration["MODEL_NAME"]           | secret versions (1; first 6 per project free)   | fixed |      0.03 |
| google_secret_manager_secret.configuration["MODEL_PROVIDER"]       | secret versions (1; first 6 per project free)   | fixed |      0.03 |
| google_secret_manager_secret.configuration["NOTION_CLIENT_ID"]     | secret versions (1; first 6 per project free)   | fixed |      0.03 |
| google_secret_manager_secret.configuration["NOTION_CLIENT_SECRET"] | secret versions (1; first 6 per project free)   | fixed |      0.03 |
| google_secret_manager_secret.configuration["OPERATOR_IDENTITIES"]  | secret versions (1; first 6 per project free)   | fixed |      0.03 |
| google_secret_manager_secret.configuration["SLACK_CLIENT_ID"]      | secret versions (1; first 6 per project free)   | fixed |      0.03 |
| google_secret_manager_secret.configuration["SLACK_CLIENT_SECRET"]  | secret versions (1; first 6 per project free)   | fixed |      0.03 |
| google_secret_manager_secret.configuration["TELEMETRY_ENDPOINT"]   | secret versions (1; first 6 per project free)   | fixed |      0.03 |
| google_cloud_run_v2_service (all)                                  | Cloud Run free tier: million requests           | usage |     -0.08 |
| google_cloud_run_v2_service (all)                                  | Cloud Run free tier: GiB-seconds                | usage |     -0.54 |
| google_cloud_run_v2_service (all)                                  | Cloud Run free tier: vCPU-seconds               | usage |     -4.32 |

- Fixed (determined by the stack): 9.91
- Usage (depends on the assumptions): 6.90
- Total: 16.80

### Assumptions

| Key                     | Value  |
| ----------------------- | ------ |
| hoursPerMonth           | 730    |
| natGB                   | 20     |
| albLcu                  | 1      |
| logIngestGBPerGroup     | 1      |
| ecrGB                   | 1.5    |
| s3GB                    | 1      |
| cloudfrontOutGB         | 10     |
| cloudfrontHttpsRequests | 500000 |
| cloudfrontFreeTier      | true   |
| oneOffTaskRunsPerMonth  | 30     |
| oneOffTaskMinutes       | 2      |
| dnsQueriesMillion       | 1      |
| secretApiRequests       | 1440   |
| declared                | {}     |
| runDefaultCpu           | 1      |
| runDefaultMemGiB        | 0.5    |
| runFreeTier             | true   |
| runActiveHours          | 60     |
| runRequestsMillion      | 0.1    |
| sqlDiskGB               | 10     |
| sqlBackupGB             | 5      |
| artifactGB              | 5      |
| kmsKeyVersions          | 1      |
| secretVersions          | 1      |
| gcsGB                   | 1      |
| logGB                   | 1      |

### Rerun

```
tools cost report <stack-file> --out docs/costs.md
```

<!-- tools-cost:end -->

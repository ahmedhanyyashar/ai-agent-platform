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

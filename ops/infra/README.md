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

locals {
  vault_environment = {
    VAULT_PROJECT_ID        = var.project_id
    VAULT_REGION            = var.region
    VAULT_ENVIRONMENT       = var.environment
    VAULT_CREDENTIAL_PREFIX = var.credential_prefix
  }

  credential_scope = "resource.name.startsWith(\"projects/${data.google_project.this.number}/secrets/${var.credential_prefix}\")"

  configuration_readers = merge([
    for name, secret in var.configuration_secrets : {
      for reader in secret.readers : "${name}/${reader}" => {
        name   = name
        reader = reader
      }
    }
  ]...)
}

resource "google_service_account" "web" {
  account_id = "${var.environment}-web"

  depends_on   = [google_project_service.this]
  display_name = "${var.environment} web application"
}

resource "google_service_account" "backend" {
  account_id = "${var.environment}-backend"

  depends_on   = [google_project_service.this]
  display_name = "${var.environment} gateway and worker"
}

resource "google_service_account" "deployer" {
  account_id = "${var.environment}-deployer"

  depends_on   = [google_project_service.this]
  display_name = "${var.environment} deployment pipeline"
}

resource "google_project_iam_custom_role" "credential_writer" {
  depends_on  = [google_project_service.this]
  role_id     = "${replace(var.environment, "-", "_")}_credential_writer"
  title       = "${var.environment} credential writer"
  permissions = ["secretmanager.secrets.create", "secretmanager.versions.add"]
}

resource "google_project_iam_custom_role" "credential_reader" {
  depends_on  = [google_project_service.this]
  role_id     = "${replace(var.environment, "-", "_")}_credential_reader"
  title       = "${var.environment} credential reader"
  permissions = ["secretmanager.versions.access"]
}

resource "google_project_iam_custom_role" "credential_destroyer" {
  depends_on  = [google_project_service.this]
  role_id     = "${replace(var.environment, "-", "_")}_credential_destroyer"
  title       = "${var.environment} credential destroyer"
  permissions = ["secretmanager.secrets.delete"]
}

resource "google_project_iam_member" "web_credential_writer" {
  project = var.project_id
  role    = google_project_iam_custom_role.credential_writer.id
  member  = google_service_account.web.member

  condition {
    title      = "credential secrets only"
    expression = local.credential_scope
  }
}

resource "google_project_iam_member" "web_credential_destroyer" {
  project = var.project_id
  role    = google_project_iam_custom_role.credential_destroyer.id
  member  = google_service_account.web.member

  condition {
    title      = "credential secrets only"
    expression = local.credential_scope
  }
}

resource "google_project_iam_member" "backend_credential_writer" {
  project = var.project_id
  role    = google_project_iam_custom_role.credential_writer.id
  member  = google_service_account.backend.member

  condition {
    title      = "credential secrets only"
    expression = local.credential_scope
  }
}

resource "google_project_iam_member" "backend_credential_reader" {
  project = var.project_id
  role    = google_project_iam_custom_role.credential_reader.id
  member  = google_service_account.backend.member

  condition {
    title      = "credential secrets only"
    expression = local.credential_scope
  }
}

resource "google_project_iam_member" "backend_credential_destroyer" {
  project = var.project_id
  role    = google_project_iam_custom_role.credential_destroyer.id
  member  = google_service_account.backend.member

  condition {
    title      = "credential secrets only"
    expression = local.credential_scope
  }
}

resource "google_secret_manager_secret_iam_member" "configuration" {
  for_each  = local.configuration_readers
  secret_id = google_secret_manager_secret.configuration[each.value.name].id
  role      = "roles/secretmanager.secretAccessor"
  member    = each.value.reader == "web" ? google_service_account.web.member : google_service_account.backend.member
}

resource "google_kms_crypto_key_iam_member" "web_encrypt" {
  crypto_key_id = google_kms_crypto_key.envelope.id
  role          = "roles/cloudkms.cryptoKeyEncrypter"
  member        = google_service_account.web.member
}

resource "google_kms_crypto_key_iam_member" "backend_wrap" {
  crypto_key_id = google_kms_crypto_key.envelope.id
  role          = "roles/cloudkms.cryptoKeyEncrypterDecrypter"
  member        = google_service_account.backend.member
}

resource "google_artifact_registry_repository_iam_member" "deployer_push" {
  repository = google_artifact_registry_repository.images.name
  location   = var.region
  role       = "roles/artifactregistry.writer"
  member     = google_service_account.deployer.member
}

resource "google_project_iam_member" "deployer_run_developer" {
  project = var.project_id
  role    = "roles/run.developer"
  member  = google_service_account.deployer.member
}

resource "google_service_account_iam_member" "deployer_acts_as_web" {
  service_account_id = google_service_account.web.name
  role               = "roles/iam.serviceAccountUser"
  member             = google_service_account.deployer.member
}

resource "google_service_account_iam_member" "deployer_acts_as_backend" {
  service_account_id = google_service_account.backend.name
  role               = "roles/iam.serviceAccountUser"
  member             = google_service_account.deployer.member
}

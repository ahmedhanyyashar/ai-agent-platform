resource "google_kms_key_ring" "vault" {
  name     = "${var.environment}-vault"
  location = var.region

  depends_on = [google_project_service.this]
}

resource "google_kms_crypto_key" "envelope" {
  name            = "envelope"
  key_ring        = google_kms_key_ring.vault.id
  purpose         = "ENCRYPT_DECRYPT"
  rotation_period = "7776000s"

  lifecycle {
    prevent_destroy = true
  }
}

resource "google_secret_manager_secret" "configuration" {
  for_each  = var.configuration_secrets
  secret_id = "${var.environment}-${each.key}"

  depends_on = [google_project_service.this]

  replication {
    auto {}
  }
}

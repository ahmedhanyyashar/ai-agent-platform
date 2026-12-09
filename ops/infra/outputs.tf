output "web_url" {
  description = "Public address of the web application."
  value       = google_cloud_run_v2_service.web.uri
}

output "backend_url" {
  description = "Internal address of the gateway and worker service."
  value       = google_cloud_run_v2_service.backend.uri
}

output "registry" {
  description = "Image repository path."
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.images.repository_id}"
}

output "workload_identity_provider" {
  description = "Provider the deploy workflow authenticates with."
  value       = google_iam_workload_identity_pool_provider.github.name
}

output "deployer_service_account" {
  description = "Service account the deploy workflow acts as."
  value       = google_service_account.deployer.email
}

output "kms_key" {
  description = "Key that wraps the envelope keys."
  value       = google_kms_crypto_key.envelope.id
}

output "database_connection_name" {
  description = "Cloud SQL instance connection name."
  value       = google_sql_database_instance.this.connection_name
}

output "database_private_ip" {
  description = "Private address of the database."
  value       = google_sql_database_instance.this.private_ip_address
}

resource "google_artifact_registry_repository" "images" {
  repository_id = "${var.environment}-images"
  location      = var.region
  format        = "DOCKER"

  depends_on = [google_project_service.this]

  cleanup_policy_dry_run = false

  cleanup_policies {
    id     = "keep-recent"
    action = "KEEP"

    most_recent_versions {
      keep_count = 20
    }
  }
}

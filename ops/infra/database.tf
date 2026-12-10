resource "google_sql_database_instance" "this" {
  name                = "${var.environment}-database"
  region              = var.region
  database_version    = var.database_version
  deletion_protection = var.deletion_protection

  settings {
    tier                        = var.database_tier
    edition                     = "ENTERPRISE"
    availability_type           = "ZONAL"
    activation_policy           = var.database_activation_policy
    disk_size                   = 10
    disk_type                   = "PD_SSD"
    disk_autoresize             = true
    disk_autoresize_limit       = 20
    deletion_protection_enabled = var.deletion_protection

    ip_configuration {
      ipv4_enabled                                  = false
      private_network                               = google_compute_network.this.id
      enable_private_path_for_google_cloud_services = true
    }

    backup_configuration {
      enabled                        = true
      point_in_time_recovery_enabled = false

      backup_retention_settings {
        retained_backups = var.backup_retention_days
      }
    }
  }

  depends_on = [google_service_networking_connection.database]
}

resource "google_sql_database" "application" {
  name     = "ai_agent_platform"
  instance = google_sql_database_instance.this.name
}

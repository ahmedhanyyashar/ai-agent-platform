terraform {
  required_version = "~> 1.17.0"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 7.0"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region

  access_token          = var.emulator_endpoint == null ? null : "emulator"
  user_project_override = false

  compute_custom_endpoint                = var.emulator_endpoint == null ? null : "${var.emulator_endpoint}/compute/v1/"
  cloud_resource_manager_custom_endpoint = var.emulator_endpoint == null ? null : "${var.emulator_endpoint}/v1/"
  iam_custom_endpoint                    = var.emulator_endpoint == null ? null : "${var.emulator_endpoint}/"
  iam_beta_custom_endpoint               = var.emulator_endpoint == null ? null : "${var.emulator_endpoint}/v1/"
  kms_custom_endpoint                    = var.emulator_endpoint == null ? null : "${var.emulator_endpoint}/v1/"
  secret_manager_custom_endpoint         = var.emulator_endpoint == null ? null : "${var.emulator_endpoint}/v1/"
  cloud_run_v2_custom_endpoint           = var.emulator_endpoint == null ? null : "${var.emulator_endpoint}/v2/"
  sql_custom_endpoint                    = var.emulator_endpoint == null ? null : "${var.emulator_endpoint}/sql/v1beta4/"
  service_usage_custom_endpoint          = var.emulator_endpoint == null ? null : "${var.emulator_endpoint}/v1/"
  resource_manager_custom_endpoint       = var.emulator_endpoint == null ? null : "${var.emulator_endpoint}/v1/"
  cloud_billing_custom_endpoint          = var.emulator_endpoint == null ? null : "${var.emulator_endpoint}/v1/"
  artifact_registry_custom_endpoint      = var.emulator_endpoint == null ? null : "${var.emulator_endpoint}/v1/"
  service_networking_custom_endpoint     = var.emulator_endpoint == null ? null : "${var.emulator_endpoint}/v1/"
}

data "google_project" "this" {
  project_id = var.project_id

  depends_on = [google_project_service.this]
}

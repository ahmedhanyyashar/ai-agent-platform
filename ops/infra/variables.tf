variable "project_id" {
  type        = string
  description = "Google Cloud project that holds the environment."
}

variable "region" {
  type        = string
  description = "Region of every regional resource."
}

variable "environment" {
  type        = string
  description = "Environment name, used as the prefix of every resource."
}

variable "web_image" {
  type        = string
  description = "Image of the web application, by digest or tag."
}

variable "backend_image" {
  type        = string
  description = "Image of the gateway and worker service, by digest or tag."
}

variable "github_repository" {
  type        = string
  description = "Repository allowed to deploy, as owner/name."
}

variable "database_tier" {
  type        = string
  description = "Cloud SQL machine tier."
}

variable "database_version" {
  type        = string
  description = "Cloud SQL Postgres version."
}

variable "database_activation_policy" {
  type        = string
  description = "ALWAYS runs the database; NEVER stops it (storage is still billed)."
  default     = "ALWAYS"

  validation {
    condition     = contains(["ALWAYS", "NEVER"], var.database_activation_policy)
    error_message = "database_activation_policy is ALWAYS or NEVER."
  }
}

variable "backup_retention_days" {
  type        = number
  description = "Automated backups kept."
}

variable "web_max_instances" {
  type        = number
  description = "Maximum instances of the web service."
}

variable "backend_max_instances" {
  type        = number
  description = "Maximum instances of the gateway and worker service."
}

variable "configuration_secrets" {
  type = map(object({
    readers = set(string)
  }))
  description = "Secrets supplied at start-up, by name, with the services that read them (web or backend). Values are added outside Terraform."
}

variable "credential_prefix" {
  type        = string
  description = "Name prefix of the secrets the application creates for stored credentials."
}

variable "web_environment" {
  type        = map(string)
  description = "Fixed environment variables of the web service."
}

variable "backend_environment" {
  type        = map(string)
  description = "Fixed environment variables of the gateway and worker service."
}

variable "deletion_protection" {
  type        = bool
  default     = true
  description = "Blocks deletion of the database and the Cloud Run services; only an emulator environment turns it off."
}

variable "emulator_endpoint" {
  type        = string
  default     = null
  description = "Base address of a Google Cloud emulator; unset against a real project."
}

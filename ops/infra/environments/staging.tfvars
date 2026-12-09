region      = "europe-west1"
environment = "staging"

database_tier         = "db-custom-2-7680"
database_version      = "POSTGRES_18"
backup_retention_days = 7

web_max_instances     = 3
backend_max_instances = 3

credential_prefix = "staging-credential-"

configuration_secrets = {
  DATABASE_URL         = { readers = ["web", "backend"] }
  AUTH_PROVIDERS       = { readers = ["web"] }
  ALLOWED_IDENTITIES   = { readers = ["web"] }
  OPERATOR_IDENTITIES  = { readers = ["web"] }
  GITHUB_CLIENT_ID     = { readers = ["web", "backend"] }
  GITHUB_CLIENT_SECRET = { readers = ["web", "backend"] }
  SLACK_CLIENT_ID      = { readers = ["web", "backend"] }
  SLACK_CLIENT_SECRET  = { readers = ["web", "backend"] }
  NOTION_CLIENT_ID     = { readers = ["web", "backend"] }
  NOTION_CLIENT_SECRET = { readers = ["web", "backend"] }
  MODEL_API_KEY        = { readers = ["web", "backend"] }
  MODEL_PROVIDER       = { readers = ["web", "backend"] }
  MODEL_NAME           = { readers = ["web", "backend"] }
  TELEMETRY_ENDPOINT   = { readers = ["web", "backend"] }
}

web_environment = {
  LOG_LEVEL          = "info"
  SECRETS_BACKEND    = "provider"
  KEY_ID             = "staging-1"
  TRUSTED_PROXY_HOPS = "1"
}

backend_environment = {
  LOG_LEVEL                = "info"
  SECRETS_BACKEND          = "provider"
  KEY_ID                   = "staging-1"
  RUN_TOKEN_KEY_ID         = "staging-run-token-1"
  WORKER_CREDENTIAL_KEY_ID = "staging-worker-credential-1"
}

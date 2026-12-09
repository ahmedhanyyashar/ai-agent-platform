import { spawnSync } from "node:child_process"
import { rmSync } from "node:fs"
import { resolve } from "node:path"

const infra = resolve("ops/infra")
const compose = resolve(
  process.env.FLOCI_GCP_COMPOSE ??
    "../../apps/floci-gcp/docker-compose.yml"
)
const container = "floci-gcp"
const endpoint = "http://localhost:4588"
const planFile = "rehearsal.tfplan"

// Resources Floci GCP cannot create, with the resources that need them.
// The rehearsal targets every other planned resource (Terraform 1.17 has no
// exclude option); ops/infra/README.md gives the reason for each.
const excluded = [
  "google_compute_global_address.database_range",
  "google_service_networking_connection.database",
  "google_sql_database_instance.this",
  "google_sql_database.application",
  "google_artifact_registry_repository.images",
  "google_artifact_registry_repository_iam_member.deployer_push",
  "google_cloud_run_v2_service.backend",
  "google_cloud_run_v2_service.web",
  "google_cloud_run_v2_service_iam_member.web_public",
  "google_cloud_run_v2_service_iam_member.backend_invoked_by_web",
  "google_kms_crypto_key_iam_member.web_encrypt",
  "google_kms_crypto_key_iam_member.backend_wrap",
]

// The key has prevent_destroy and Google Cloud never deletes a key ring, so
// the rehearsal leaves both in place when it destroys. Destroying a project
// service would also destroy everything that depends on it, the key included.
const kept = [
  "google_kms_crypto_key.envelope",
  "google_kms_key_ring.vault",
  "google_project_service.this",
]

function listed(address: string, names: string[]) {
  return names.some(
    (name) =>
      address === name || address.startsWith(`${name}[`)
  )
}

const variables = [
  "-var-file=environments/staging.tfvars",
  "-var-file=environments/emulator.tfvars",
]

function run(
  command: string,
  args: string[],
  cwd?: string
) {
  const { status, error } = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
  })
  if (error?.message.includes("ENOENT")) {
    throw new Error(
      `${command} is not installed or not on PATH`
    )
  }
  return status === 0
}

function terraform(...args: string[]) {
  return run("terraform", args, infra)
}

function targets() {
  const shown = spawnSync(
    "terraform",
    ["show", "-json", planFile],
    {
      cwd: infra,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    }
  )
  const plan = JSON.parse(shown.stdout) as {
    resource_changes: { address: string }[]
  }
  return plan.resource_changes
    .map((change) => change.address)
    .filter((address) => !listed(address, excluded))
    .map((address) => `-target=${address}`)
}

async function waitForEmulator() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      await fetch(endpoint)
      return
    } catch {
      await new Promise((done) => setTimeout(done, 1_000))
    }
  }
  throw new Error(
    `the emulator did not answer at ${endpoint}`
  )
}

let succeeded = false
try {
  if (!run("terraform", ["version"])) {
    throw new Error(
      "terraform is not installed or not on PATH"
    )
  }
  process.env.FLOCI_GCP_STORAGE_MODE = "memory"
  if (
    !run("docker", [
      "compose",
      "-f",
      compose,
      "up",
      "-d",
      "--force-recreate",
    ])
  ) {
    throw new Error("the emulator did not start")
  }
  await waitForEmulator()
  const planned =
    terraform("init", "-input=false") &&
    terraform(
      "plan",
      "-input=false",
      `-out=${planFile}`,
      ...variables
    )
  if (planned) {
    const scope = targets()
    const applied = terraform(
      "apply",
      "-input=false",
      "-auto-approve",
      ...variables,
      ...scope
    )
    const destroyed = terraform(
      "destroy",
      "-input=false",
      "-auto-approve",
      ...variables,
      ...scope.filter(
        (target) => !listed(target.slice(8), kept)
      )
    )
    succeeded = applied && destroyed
  }
} catch (error) {
  console.error(
    error instanceof Error ? error.message : error
  )
} finally {
  run("docker", ["stop", container])
  for (const file of [
    "terraform.tfstate",
    "terraform.tfstate.backup",
    planFile,
  ]) {
    rmSync(resolve(infra, file), { force: true })
  }
}
process.exit(succeeded ? 0 : 1)

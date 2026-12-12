import { loadConfig } from "@/lib/config"

// Next catches an error thrown from register and keeps serving, so a failed
// check logs its message and stops the process explicitly.
export function checkSettings() {
  try {
    loadConfig("web")
  } catch (error) {
    console.error(
      error instanceof Error ? error.message : error
    )
    process.exit(1)
  }
}

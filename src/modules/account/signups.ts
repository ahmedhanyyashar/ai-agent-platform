import { parameters } from "@/lib/config"
import {
  latestSupportCount,
  withSystem,
  type Database,
} from "@/lib/data-access"

// Sign-ups pause while the latest recorded count of open
// support items exceeds the pause threshold.
export async function signUpsPaused(db: Database) {
  const latest = await withSystem(
    db,
    "auth",
    latestSupportCount
  )
  return (
    latest !== null &&
    latest.openItems > parameters.supportPauseOpenItems
  )
}

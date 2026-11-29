import { parameters } from "@/lib/config"
import {
  latestSupportCount,
  withSystem,
  type Database,
} from "@/lib/data-access"

// FR-91, BR-33: sign-ups pause while the latest recorded count of open
// support items exceeds P-17.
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

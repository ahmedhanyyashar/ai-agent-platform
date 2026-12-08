import { createHash } from "node:crypto"

import { parameters } from "@/lib/config"
import {
  createDemoAccount,
  takeSignInRequest,
  withSystem,
  type Database,
} from "@/lib/data-access"

import { seedDemoWorkspace } from "./demo-seed"
import { createSession } from "./sessions"
import { signUpsPaused } from "./signups"

export const demoMessage =
  "Demo accounts use the sample apps and cannot connect real apps."

// What a refused demo sign-in tells the visitor.
export const demoRefusals = {
  rate_limited:
    "Too many demo sign-ins from this address. Try again later.",
  demo_full: "The demo is full right now. Try again later.",
  signups_paused:
    "Sign-ups are paused while support catches up. Try again later.",
} as const

// The client address from x-forwarded-for: the entry the trusted proxy
// appended, `hops` places from the right, so entries the client put in front
// are ignored. With no trusted proxy, no header or a header with fewer
// entries than hops, the address is unknown and visitors share one bucket,
// which limits strictly rather than not at all.
export function clientAddress(
  forwardedFor: string | null,
  hops: number
) {
  if (hops <= 0 || !forwardedFor) return null
  const entries = forwardedFor
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean)
  return entries[entries.length - hops] ?? null
}

let unknownAddressLogged = false

// The address is kept only as a hash, to count sign-ins per address. Null
// when the address cannot be read: the limits then count nothing, because a
// key shared by every such request would let a few lock everyone out. The
// first such request is logged.
export function originOf(address: string | null) {
  const trimmed = address?.trim()
  if (!trimmed) {
    if (!unknownAddressLogged) {
      unknownAddressLogged = true
      console.warn(
        "sign-in limits: no client address in x-forwarded-for; requests without one are not limited per address"
      )
    }
    return null
  }
  return createHash("sha256")
    .update(trimmed)
    .digest("hex")
    .slice(0, 32)
}

// Try the demo makes a throwaway account whose workspace is the
// sample apps over the seeded workspace of demo-seed.ts, and signs the
// visitor in. Each address may
// make a limited number of sign-ins an hour and only a capped number of demo accounts may be live at once, so the
// unauthenticated door cannot be used to spend the platform's model budget
// without limit.
export async function startDemo(
  db: Database,
  address: string | null,
  now = new Date()
) {
  if (await signUpsPaused(db)) {
    return {
      ok: false as const,
      reason: "signups_paused" as const,
    }
  }
  const made = await withSystem(db, "auth", (scope) =>
    createDemoAccount(scope, {
      origin: originOf(address),
      now,
      perAddressPerHour:
        parameters.demoSignInsPerAddressPerHour,
      liveCap: parameters.liveDemoAccountsCap,
      lifetimeHours: parameters.demoAccountLifetimeHours,
    })
  )
  if (!made.ok) return made
  await seedDemoWorkspace(db, made.accountId, now)
  return {
    ok: true as const,
    accountId: made.accountId,
    token: await createSession(db, made.accountId),
  }
}

// Counts a sign-in or demo request of the client address (kept only
// as a hash) against the request limit of the sign-in window. Null while the
// address is within the limit or unknown, otherwise the seconds until its
// window ends.
export async function limitSignIn(
  db: Database,
  address: string | null,
  now = new Date()
) {
  const origin = originOf(address)
  if (!origin) return null
  const { count, endsAt } = await withSystem(
    db,
    "auth",
    (scope) =>
      takeSignInRequest(
        scope,
        origin,
        parameters.signInWindowMinutes * 60,
        now
      )
  )
  return count <= parameters.signInRequestsPerWindow
    ? null
    : Math.max(
        1,
        Math.ceil((endsAt.getTime() - now.getTime()) / 1000)
      )
}

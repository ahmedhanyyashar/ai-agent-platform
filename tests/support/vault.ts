import { mkdtemp } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"

import { createLocalVault } from "@/lib/secrets/local"

// A development vault in a temporary directory, opened by each identity.
export async function testVault() {
  const dir = await mkdtemp(path.join(tmpdir(), "vault-"))
  const open = (
    identity: "connections" | "gateway" | "worker"
  ) => createLocalVault({ dir, keyId: "test-1", identity })
  return {
    dir,
    connections: open("connections"),
    gateway: open("gateway"),
    worker: open("worker"),
  }
}

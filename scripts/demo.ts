// The local demo in one command: `pnpm demo`. Starts the database, applies the
// migrations and runs the web application, the worker and the gateway with a
// script answering for demo accounts and the operator sign-in switched on.
// The demo data is made at sign-in, so running this again changes nothing.
import { spawn, spawnSync } from "node:child_process"
import { copyFileSync, existsSync } from "node:fs"
import { connect } from "node:net"

const url = "http://localhost:3000"
const env = {
  ...process.env,
  DEMO_REPLIES: "scripted",
  DEMO_OPERATOR: "1",
  // no proxy in front: no per-address limit on sign-ins
  TRUSTED_PROXY_HOPS: "0",
}

function busy(port: number) {
  return new Promise<boolean>((resolve) => {
    const socket = connect(port, "localhost")
    socket.once("connect", () => {
      socket.destroy()
      resolve(true)
    })
    socket.once("error", () => resolve(false))
  })
}

function run(command: string) {
  const { status } = spawnSync(command, {
    shell: true,
    stdio: "inherit",
    env,
  })
  if (status !== 0) process.exit(status ?? 1)
}

for (const port of [3000, 4001, 4002]) {
  if (await busy(port)) {
    console.error(
      `Port ${port} is in use. Stop what is running there (a demo or \`pnpm dev\`), then run \`pnpm demo\` again.`
    )
    process.exit(1)
  }
}

if (!existsSync(".env")) {
  copyFileSync(".env.example", ".env")
  console.log("Created .env from .env.example")
}
run("docker compose -f docker/compose.yaml up -d --wait")
run("pnpm db:migrate")

const servers = spawn("pnpm dev", {
  shell: true,
  stdio: "inherit",
  env,
})
// Ctrl+C reaches the servers too; wait for them to stop
process.on("SIGINT", () => {})
servers.on("exit", (code) => process.exit(code ?? 0))

while (
  !(await fetch(`${url}/sign-in`).catch(() => null))?.ok
) {
  await new Promise((done) => setTimeout(done, 1000))
}
console.log(`
  Demo ready
  App               ${url}/sign-in
  Account holder    "Try the demo" (no password)
  Operator          "Open the operator console" (no password), ${url}/operator
  User guide        ${url}/guide

  Ctrl+C stops the servers. The database container keeps running:
  docker compose -f docker/compose.yaml stop
`)

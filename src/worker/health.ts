import { createServer } from "node:http"

export function createHealthServer() {
  return createServer((req, res) => {
    const ok = req.method === "GET" && req.url === "/health"
    res.writeHead(ok ? 200 : 404, {
      "content-type": "application/json",
    })
    res.end(JSON.stringify(ok ? { status: "ok" } : {}))
  })
}

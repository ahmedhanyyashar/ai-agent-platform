import { createServer } from "node:http"

import { performActionRequest } from "@/lib/contracts"

import { health } from "./health"
import { performAction } from "./perform"

async function readJson(
  req: AsyncIterable<Buffer>
): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk)
  try {
    return JSON.parse(
      Buffer.concat(chunks).toString("utf8")
    )
  } catch {
    return undefined
  }
}

export function createGatewayServer() {
  return createServer((req, res) => {
    const send = (status: number, body: unknown) => {
      res.writeHead(status, {
        "content-type": "application/json",
      })
      res.end(JSON.stringify(body))
    }
    void (async () => {
      if (req.method === "GET" && req.url === "/health") {
        return send(200, health())
      }
      if (req.method === "POST" && req.url === "/actions") {
        const parsed = performActionRequest.safeParse(
          await readJson(req)
        )
        if (!parsed.success) {
          return send(400, {
            reason: "invalid_request",
            message: "The action request is malformed.",
          })
        }
        return send(200, performAction(parsed.data))
      }
      send(404, {
        reason: "not_found",
        message: "No such route.",
      })
    })().catch(() =>
      send(500, {
        reason: "internal",
        message:
          "The gateway failed to handle the request.",
      })
    )
  })
}

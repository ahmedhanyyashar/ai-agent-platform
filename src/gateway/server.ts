import { createServer } from "node:http"

import { performActionRequest } from "@/lib/contracts"
import {
  newRequestId,
  recordMetric,
  withCorrelation,
  type Logger,
} from "@/lib/telemetry"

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

function header(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined
}

export function createGatewayServer(log: Logger) {
  return createServer((req, res) => {
    const send = (status: number, body: unknown) => {
      res.writeHead(status, {
        "content-type": "application/json",
      })
      res.end(JSON.stringify(body))
    }
    const requestId =
      header(req.headers["x-request-id"]) ?? newRequestId()
    void withCorrelation(
      { requestId, runId: header(req.headers["x-run-id"]) },
      async () => {
        if (req.method === "GET" && req.url === "/health") {
          return send(200, health())
        }
        if (
          req.method === "POST" &&
          req.url === "/actions"
        ) {
          const parsed = performActionRequest.safeParse(
            await readJson(req)
          )
          if (!parsed.success) {
            log.warn("action request malformed")
            return send(400, {
              reason: "invalid_request",
              message: "The action request is malformed.",
            })
          }
          const response = performAction(parsed.data)
          log.info("action handled", {
            app: parsed.data.app,
            action: parsed.data.action,
            status: response.status,
          })
          recordMetric("gateway.actions", 1, {
            app: parsed.data.app,
            status: response.status,
          })
          return send(200, response)
        }
        send(404, {
          reason: "not_found",
          message: "No such route.",
        })
      }
    ).catch((error: unknown) => {
      log.error("gateway failed to handle the request", {
        error,
      })
      send(500, {
        reason: "internal",
        message:
          "The gateway failed to handle the request.",
      })
    })
  })
}

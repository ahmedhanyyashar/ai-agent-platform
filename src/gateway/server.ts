import { timingSafeEqual } from "node:crypto"
import { createServer } from "node:http"

import { loadConfig } from "@/lib/config"
import {
  issueRunTokenRequest,
  performActionRequest,
  revokeConnectionRequest,
} from "@/lib/contracts"
import {
  newRequestId,
  recordMetric,
  withCorrelation,
  type Logger,
} from "@/lib/telemetry"

import { health } from "./health"
import {
  issueRunToken,
  performAction,
  revokeConnection,
  type GatewayDeps,
} from "./perform"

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

// The worker's credential arrives as a bearer value, compared in constant
// time.
function workerAuthorized(
  authorization: string | undefined,
  expected: Buffer
) {
  const given = Buffer.from(
    authorization?.replace(/^Bearer /, "") ?? "",
    "base64url"
  )
  return (
    given.length === expected.length &&
    timingSafeEqual(given, expected)
  )
}

function header(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined
}

export function createGatewayServer(
  log: Logger,
  deps: GatewayDeps
) {
  return createServer((req, res) => {
    const send = (status: number, body: unknown) => {
      res.writeHead(status, {
        "content-type": "application/json",
      })
      res.end(JSON.stringify(body))
    }
    // the caller closing the connection before the answer is sent
    const disconnected = new AbortController()
    res.on("close", () => {
      if (!res.writableEnded) disconnected.abort()
    })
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
          const response = await performAction(
            deps,
            parsed.data,
            disconnected.signal
          )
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
        if (
          req.method === "POST" &&
          req.url === "/connections/revoke"
        ) {
          const parsed = revokeConnectionRequest.safeParse(
            await readJson(req)
          )
          if (!parsed.success) {
            return send(400, {
              reason: "invalid_request",
              message:
                "The revocation request is malformed.",
            })
          }
          const revoked = await revokeConnection(
            deps,
            parsed.data
          )
          log.info("revocation handled", {
            app: parsed.data.app,
            revoked,
          })
          return send(200, { revoked })
        }
        if (
          req.method === "POST" &&
          req.url === "/run-tokens"
        ) {
          if (
            !workerAuthorized(
              header(req.headers.authorization),
              deps.workerCredential
            )
          ) {
            log.warn("run token request not authorized")
            return send(401, {
              reason: "unauthenticated",
              message:
                "The worker credential is missing or wrong.",
            })
          }
          const parsed = issueRunTokenRequest.safeParse(
            await readJson(req)
          )
          if (!parsed.success) {
            return send(400, {
              reason: "invalid_request",
              message: "The token request is malformed.",
            })
          }
          const runToken = await issueRunToken(
            deps,
            parsed.data.runId,
            loadConfig("gateway").parameters
              .runTimeLimitMinutes
          )
          return runToken
            ? send(200, { runToken })
            : send(404, {
                reason: "not_found",
                message: "No running run with that id.",
              })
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

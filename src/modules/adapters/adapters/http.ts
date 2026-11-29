import type {
  PerformInput,
  PerformOutcome,
} from "../contract"

// Maps an app's HTTP answer to the outcomes the platform knows (IF-2): a
// rejected credential is an invalid connection, a refusal or missing item is
// the app's error, an outage or rate limit is a platform service failure.
export function failure(
  name: string,
  status: number
): PerformOutcome {
  if (status === 401) {
    return {
      status: "failed",
      reason: "connection_invalid",
      message: `${name} no longer accepts the connection.`,
    }
  }
  if (status >= 500 || status === 429) {
    return {
      status: "failed",
      reason: "service_error",
      message: `${name} is not answering right now.`,
    }
  }
  return {
    status: "failed",
    reason: "app_error",
    message: `${name} refused the request (${status}).`,
  }
}

// One call to an app with the connection's credential as a bearer token. A
// network failure is a service error; the credential never reaches a message.
export async function call(
  name: string,
  input: PerformInput,
  url: string,
  init: {
    method: string
    body?: unknown
    headers?: Record<string, string>
  }
): Promise<
  | { ok: true; body: unknown }
  | { ok: false; outcome: PerformOutcome }
> {
  try {
    const response = await input.fetch(url, {
      method: init.method,
      headers: {
        "content-type": "application/json",
        ...init.headers,
        ...(input.credential
          ? { authorization: `Bearer ${input.credential}` }
          : {}),
      },
      body:
        init.body === undefined
          ? undefined
          : JSON.stringify(init.body),
    })
    if (!response.ok) {
      return {
        ok: false,
        outcome: failure(name, response.status),
      }
    }
    return { ok: true, body: await response.json() }
  } catch {
    return { ok: false, outcome: failure(name, 503) }
  }
}

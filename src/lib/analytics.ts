// The only place that uses PostHog. Without NEXT_PUBLIC_POSTHOG_KEY every
// function here does nothing and posthog-js is never loaded.

const product = "ai-agent-platform"

// The events of the main visitor journey, in funnel order, with their props.
// Props hold only short fixed values, never text typed by a visitor and
// never an id.
export type AnalyticsEvents = {
  demo_entry_click: undefined
  agent_create_submit: undefined
  agent_save: undefined
  run_start: undefined
  run_steps_show: undefined
  run_finish: {
    status: "completed" | "failed" | "cancelled" | "skipped"
  }
}

type Client = typeof import("posthog-js").default

type CaptureResult = import("posthog-js").CaptureResult

const urlKeys = [
  "$current_url",
  "$pathname",
  "$referrer",
  "$initial_current_url",
  "$initial_pathname",
  "$initial_referrer",
  "$session_entry_url",
  "$session_entry_pathname",
  "$session_entry_referrer",
  "$prev_pageview_pathname",
  "$external_click_url",
]

function stripIds(event: CaptureResult | null) {
  const props = event?.properties
  if (props) {
    for (const key of urlKeys) {
      if (typeof props[key] === "string")
        props[key] = pagePath(props[key])
    }
  }
  return event
}

let client: Promise<Client> | null = null

function load(): Promise<Client> | null {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY
  if (!key) return null
  client ??= import("posthog-js").then(
    ({ default: posthog }) => {
      const replay =
        process.env.NEXT_PUBLIC_POSTHOG_REPLAY === "1"
      posthog.init(key, {
        api_host:
          process.env.NEXT_PUBLIC_POSTHOG_HOST ??
          "https://eu.i.posthog.com",
        // no cookie, no storage; PostHog derives the visitor id on its server
        cookieless_mode: "always",
        person_profiles: "never",
        autocapture: false,
        capture_pageview: false,
        capture_pageleave: false,
        // send each event at once: a batch waits seconds and is lost when
        // the page is left first
        request_batching: false,
        // paths carry ids; no event leaves with one
        before_send: stripIds,
        disable_surveys: true,
        advanced_disable_flags: true,
        disable_session_recording: !replay,
        session_recording: {
          maskAllInputs: true,
          maskTextSelector: "*",
        },
      })
      posthog.register({ product })
      return posthog
    }
  )
  return client
}

export function track<N extends keyof AnalyticsEvents>(
  name: N,
  ...props: AnalyticsEvents[N] extends undefined
    ? []
    : [AnalyticsEvents[N]]
) {
  void load()?.then((posthog) =>
    posthog.capture(name, props[0])
  )
}

// Route paths carry ids; the path sent has them replaced.
export function pagePath(pathname: string) {
  return pathname
    .replace(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,
      ":id"
    )
    .replace(/\/\d+(?=[/?#]|$)/g, "/:id")
}

export function trackPageview(pathname: string) {
  void load()?.then((posthog) =>
    posthog.capture("$pageview", { $pathname: pathname })
  )
}

# Analytics

The demo counts how far visitors get through its main journey. It uses PostHog, and only when `NEXT_PUBLIC_POSTHOG_KEY` is set at build time. All of the code that talks to PostHog is in [src/lib/analytics.ts](../src/lib/analytics.ts).

## What is collected

- One page view per route change.
- The events below, each with at most one property from a fixed list of values.
- Every event carries the property `product` with the value `ai-agent-platform`.
- The browser's standard request data that PostHog records with any event (user agent, screen size, referrer).

## What is not collected

- No cookie and no local or session storage entry. PostHog runs in cookieless server hash mode: the visitor id is derived on PostHog's server from request data and a rotating salt, so a funnel holds across full page loads and no id is kept on the device.
- No identification of a person: no account id, email or name, and no person profiles.
- No autocapture: clicks, form values and text typed are not read.
- No session replay unless `NEXT_PUBLIC_POSTHOG_REPLAY=1`. When on, all inputs and all text are masked.

Ids are stripped from every event path: the current URL, the path and the referrer of every event, page views included, carry `:id` in place of any id.

Because nothing is stored on the visitor's device, there is no consent banner.

The PostHog project must have the cookieless server hash mode setting set to Stateless (project settings, Web analytics). With it off, PostHog ignores every event this app sends.

## Settings

| Variable                     | Meaning                                                    |
| ---------------------------- | ---------------------------------------------------------- |
| `NEXT_PUBLIC_POSTHOG_KEY`    | Project key. Unset turns analytics off.                    |
| `NEXT_PUBLIC_POSTHOG_HOST`   | Where events are sent. Default `https://eu.i.posthog.com`. |
| `NEXT_PUBLIC_POSTHOG_REPLAY` | `1` turns on masked session replay. Default off.           |

The app sets no Content-Security-Policy header, so no origin is allowed or refused for PostHog. A deployment that adds one must allow the host (and, with replay on, its assets host) only when the key is set.

## Events and funnel

In journey order:

| Step | Event                 | Fires when                                            | Property                                          |
| ---- | --------------------- | ----------------------------------------------------- | ------------------------------------------------- |
| 1    | `demo_entry_click`    | The visitor chooses Try the demo on the sign-in page. | none                                              |
| 2    | `agent_create_submit` | A description is sent on the create-agent page.       | none                                              |
| 3    | `agent_save`          | The drafted agent is saved.                           | none                                              |
| 4    | `run_start`           | A run is started with Run now.                        | none                                              |
| 5    | `run_steps_show`      | The first step of a run appears.                      | none                                              |
| 6    | `run_finish`          | A run page shows a finished run.                      | `status`: completed, failed, cancelled or skipped |

`run_finish` also fires when a finished run is opened later, so it counts views of finished runs, not only runs finished while watched.

## Turn it off

Leave `NEXT_PUBLIC_POSTHOG_KEY` unset (or remove it) and rebuild. The browser then loads no PostHog code and makes no request to it.

## Verify

1. Build with a test key and a host that records requests, for example `NEXT_PUBLIC_POSTHOG_KEY=phc_test NEXT_PUBLIC_POSTHOG_HOST=http://localhost:9999 pnpm build`.
2. Walk the journey and check that the host receives the events above in order, each with `product`.
3. In the browser's storage panel, check that cookies, local storage and session storage are empty.
4. Build without the key and check that the network panel shows no request to the host.

Events are sent one request each, at once, not in a batch, so a page view is stored even when the next page load follows within a second.

### End-to-end tests

- posthog-js drops every event from a headless browser. A test that expects events must hide `navigator.webdriver` and `navigator.userAgentData` and set a user agent without `HeadlessChrome`.
- A production start (`pnpm start`) refuses to run without `TRUSTED_PROXY_HOPS`. For a local start with no proxy in front, set `TRUSTED_PROXY_HOPS=0`.

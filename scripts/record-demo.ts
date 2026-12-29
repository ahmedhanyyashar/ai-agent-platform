// Records the demo walk-through and retakes the screenshots against the
// running development stack (pnpm dev, with the database migrated).
//
//   pnpm exec tsx scripts/record-demo.ts <video-folder> [video|screenshots]
//
// The demo sign-in is limited per address and hour, so a second run within
// the hour needs the demo accounts of the development database cleared.
//
// The video is written to <video-folder>/demo.webm and the screenshots to
// docs/images. The creation steps are scripted at the route with outputs saved
// in tests/fixtures/usability-pass, so no model is called.
import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
} from "node:fs"
import { join } from "node:path"

import {
  chromium,
  type Browser,
  type BrowserContext,
  type Page,
} from "@playwright/test"

const BASE = "http://localhost:3000"
const OUT = "docs/images"
const FIXTURES = "tests/fixtures/usability-pass"

function saved(name: string) {
  return JSON.parse(
    readFileSync(join(FIXTURES, `${name}.json`), "utf8")
  )
}

async function signIn(page: Page) {
  await page.goto(`${BASE}/sign-in`)
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await page.waitForURL((url) => url.pathname === "/")
}

async function settle(page: Page, ms = 900) {
  await page.waitForLoadState("networkidle")
  await page.waitForTimeout(ms)
}

async function script(page: Page) {
  const question = saved("p01")
  const draft = saved("p31")
  await page.route("**/api/v1/creation-sessions", (route) =>
    route.fulfill({
      json: {
        id: "scripted",
        status: "clarifying",
        question: question.question,
      },
    })
  )
  await page.route(
    "**/api/v1/creation-sessions/scripted/answers",
    (route) =>
      route.fulfill({
        json: {
          id: "scripted",
          status: "draft_ready",
          draft: draft.draft,
        },
      })
  )
}

async function agentPath(page: Page) {
  await page.goto(`${BASE}/agents`)
  await settle(page, 300)
  const hrefs = await page
    .getByRole("main")
    .getByRole("link")
    .evaluateAll((els) =>
      els.map(
        (e) =>
          (e as HTMLAnchorElement).getAttribute("href") ??
          ""
      )
    )
  const href = hrefs.find((h) =>
    /^\/agents\/[0-9a-f-]{36}$/.test(h)
  )
  if (!href)
    throw new Error("the demo workspace has no agent")
  return href
}

async function runPaths(page: Page) {
  await page.goto(`${BASE}/runs`)
  await settle(page, 300)
  // a run row is one link that starts with its status
  const rows = await page
    .getByRole("main")
    .locator('a[href^="/runs/"]')
    .evaluateAll((els) =>
      els.map((a) => ({
        text: (a as HTMLElement).innerText.trim(),
        href: a.getAttribute("href") ?? "",
      }))
    )
  const pick = (word: string) =>
    rows.find((r) => r.text.startsWith(word) && r.href)
      ?.href
  const live = pick("Running")
  const failed = pick("Failed")
  const result = pick("Completed")
  if (!live || !failed || !result)
    throw new Error(
      `the demo workspace lacks a running, failed or completed run: ${rows
        .map((r) =>
          r.text.slice(0, 24).replace(/\s+/g, " ")
        )
        .join(" / ")}`
    )
  return { live, failed, result }
}

// One demo account serves every screenshot: the sign-in is rate limited.
let state:
  | Awaited<ReturnType<BrowserContext["storageState"]>>
  | undefined

async function newContext(
  browser: Browser,
  theme: "light" | "dark",
  viewport: { width: number; height: number },
  extra: { video?: string; anonymous?: boolean } = {}
) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    ...(state && !extra.anonymous
      ? { storageState: state }
      : {}),
    ...(extra.video
      ? {
          recordVideo: { dir: extra.video, size: viewport },
        }
      : {}),
  })
  await context.addInitScript((value) => {
    localStorage.setItem("theme", value)
  }, theme)
  return context
}

async function shoot(
  page: Page,
  path: string,
  name: string,
  theme: string
) {
  await page.goto(`${BASE}${path}`)
  await settle(page)
  await page.screenshot({
    path: join(OUT, `${name}.${theme}.png`),
  })
}

async function screenshots(browser: Browser) {
  const desktop = { width: 1280, height: 800 }
  const phone = { width: 390, height: 844 }
  const anonymous = await newContext(
    browser,
    "light",
    desktop,
    {
      anonymous: true,
    }
  )
  const visitor = await anonymous.newPage()
  await visitor.goto(`${BASE}/sign-in`)
  await settle(visitor)
  await visitor.screenshot({
    path: join(OUT, "sign-in.light.png"),
  })
  await signIn(visitor)
  state = await anonymous.storageState()
  await anonymous.close()
  for (const theme of ["light", "dark"] as const) {
    const context = await newContext(
      browser,
      theme,
      desktop
    )
    const page = await context.newPage()
    const agent = await agentPath(page)
    const runs = await runPaths(page)
    await shoot(page, "/", "dashboard", theme)
    await shoot(page, "/agents", "agents", theme)
    await shoot(page, agent, "agent", theme)
    await shoot(page, "/runs", "runs", theme)
    await shoot(page, runs.live, "run-live", theme)
    await shoot(page, runs.failed, "run-failed", theme)
    await shoot(page, runs.result, "run-result", theme)
    await shoot(page, "/apps", "apps", theme)
    await shoot(
      page,
      "/notifications",
      "notifications",
      theme
    )
    await shoot(page, "/account", "account", theme)
    await context.close()
  }
  const context = await newContext(browser, "light", phone)
  const page = await context.newPage()
  const agent = await agentPath(page)
  const runs = await runPaths(page)
  await shoot(page, "/", "dashboard.phone", "light")
  await shoot(page, agent, "agent.phone", "light")
  await shoot(
    page,
    runs.result,
    "run-result.phone",
    "light"
  )
  await context.close()
}

async function video(browser: Browser, folder: string) {
  mkdirSync(folder, { recursive: true })
  const context: BrowserContext = await newContext(
    browser,
    "light",
    { width: 1280, height: 800 },
    { video: folder, anonymous: true }
  )
  const page = await context.newPage()
  await page.goto(`${BASE}/sign-in`)
  await settle(page, 1500)
  await signIn(page)
  await settle(page, 2500)

  await script(page)
  await page.goto(`${BASE}/agents/new`)
  await settle(page, 800)
  await page
    .getByLabel("What should the agent do?")
    .pressSequentially(saved("p31").prompt, { delay: 25 })
  await page.waitForTimeout(600)
  await page
    .getByRole("button", { name: "Continue" })
    .click()
  await page
    .getByRole("heading", { name: /Question 1 of at most/ })
    .waitFor()
  await settle(page, 1800)
  await page.getByRole("radio").first().check()
  await page.waitForTimeout(700)
  await page
    .getByRole("button", { name: "Continue" })
    .click()
  await page
    .getByRole("heading", { name: "Review your agent" })
    .waitFor()
  await settle(page, 3000)
  await page.unroute("**/api/v1/creation-sessions")

  const agent = await agentPath(page)
  const runs = await runPaths(page)
  const tour = [
    ["/agents", 2200],
    [agent, 2500],
    ["/runs", 2200],
    [runs.live, 2500],
    [runs.failed, 3000],
    [runs.result, 3000],
    ["/notifications", 2200],
    ["/apps", 2500],
    ["/account", 2200],
    ["/", 2500],
  ] as const
  for (const [path, wait] of tour) {
    await page.goto(`${BASE}${path}`)
    await settle(page, wait)
  }
  await context.close()
  const file = readdirSync(folder).find((f) =>
    f.endsWith(".webm")
  )
  if (!file) throw new Error("no video was written")
  copyFileSync(
    join(folder, file),
    join(folder, "demo.webm")
  )
}

const folder = process.argv[2]
if (!folder)
  throw new Error("usage: record-demo.ts <video-folder>")
mkdirSync(OUT, { recursive: true })
const only = process.argv[3]
const browser = await chromium.launch()
if (only !== "video") await screenshots(browser)
if (only !== "screenshots") await video(browser, folder)
await browser.close()
console.log("done")

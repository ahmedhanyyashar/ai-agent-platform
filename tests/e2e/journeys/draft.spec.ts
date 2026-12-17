import type { Page } from "@playwright/test"

import {
  demoAccountId,
  emptyWorkspace,
  pool,
  seedAgent,
} from "../support/stack"
import { expect, test } from "../support/test"

// The development stack has no reasoning service, so the creation sessions
// are scripted at the route, as the answers a model would shape: one
// question, then a draft. The pages, the form, the apps list and the
// quota are the real ones.
const draft = {
  name: "Issue digest",
  description: "Lists open issues",
  objective: "Summarise the open issues",
  instructions: "Read the open issues and summarise them.",
  outputFormat: "Summary: text",
  schedule: { kind: "manual" },
  skills: [{ app: "github", actions: ["list_issues"] }],
  assumptions: ["Only the main repository is read."],
  unsupportedApps: ["trello"],
}

async function signInDemo(page: Page) {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page).toHaveURL("/")
}

async function script(page: Page, failFirst = false) {
  let generated = 0
  await page.route("**/api/v1/creation-sessions", (route) =>
    route.fulfill({
      json: {
        id: "scripted",
        status: "clarifying",
        question: {
          text: "How often should it run?",
          options: ["Every morning", "Every week"],
          number: 1,
          of: 3,
        },
      },
    })
  )
  await page.route(
    "**/api/v1/creation-sessions/scripted/answers",
    (route) =>
      route.fulfill({
        json: failFirst
          ? { id: "scripted", status: "failed" }
          : {
              id: "scripted",
              status: "draft_ready",
              draft,
            },
      })
  )
  await page.route(
    "**/api/v1/creation-sessions/scripted/retry",
    (route) => {
      generated += 1
      return route.fulfill({
        json: {
          id: "scripted",
          status: "draft_ready",
          draft,
        },
      })
    }
  )
  return () => generated
}

async function reachDraft(page: Page) {
  await page.goto("/agents/new")
  const submit = page.getByRole("button", {
    name: "Continue",
  })
  // the field is controlled: a fill before hydration is put back to the old
  // value, which leaves the button disabled, so the fill is repeated
  await expect(async () => {
    await page
      .getByLabel("What should the agent do?")
      .fill("Summarise my open issues")
    await expect(submit).toBeEnabled({ timeout: 2_000 })
  }).toPass()
  await submit.click()
  await expect(
    page.getByRole("heading", {
      name: "Question 1 of at most 3",
    })
  ).toBeVisible()
  await page.getByLabel("Every morning").check()
  await page
    .getByRole("button", { name: "Continue" })
    .click()
}

test("a question is answered and the draft is reviewed with its assumptions", async ({
  page,
}) => {
  await signInDemo(page)
  await script(page)
  await reachDraft(page)
  await expect(
    page.getByRole("heading", { name: "Review your agent" })
  ).toBeVisible()
  const main = page.getByRole("main")
  await expect(
    main.getByText("Only the main repository is read.")
  ).toBeVisible()
  await expect(
    main.getByText("Not supported yet: trello.")
  ).toBeVisible()
  await expect(
    main.getByText("Not connected")
  ).toBeVisible()
  await expect(
    main.getByRole("link", { name: /^Connect / })
  ).toHaveAttribute(
    "href",
    "/api/v1/connections/start?app=github"
  )
  await expect(main.getByLabel("Name")).toHaveValue(
    "Issue digest"
  )
})

test("an empty required field is marked and takes focus, then the draft saves", async ({
  page,
}) => {
  await signInDemo(page)
  const accountId = await demoAccountId()
  const savedId = await seedAgent(accountId, "Saved draft")
  await script(page)
  let saved: Record<string, string> | null = null
  await page.route(
    "**/api/v1/creation-sessions/scripted/save",
    (route) => {
      saved = route.request().postDataJSON()
      return route.fulfill({ json: { id: savedId } })
    }
  )
  await reachDraft(page)
  const name = page.getByLabel("Name")
  await name.fill("")
  await page
    .getByRole("button", { name: "Save agent" })
    .click()
  await expect(
    page.getByText("Name is required.")
  ).toBeVisible()
  await expect(name).toBeFocused()
  expect(saved).toBeNull()

  await name.fill("Renamed digest")
  await page
    .getByRole("button", { name: "Save agent" })
    .click()
  await expect(page).toHaveURL(`/agents/${savedId}`)
  expect(saved).toMatchObject({ name: "Renamed digest" })
})

test("a failed draft keeps the answers and the retry reaches the draft", async ({
  page,
}) => {
  await signInDemo(page)
  const retries = await script(page, true)
  await reachDraft(page)
  await expect(
    page.getByText("Your prompt and answers are kept.")
  ).toBeVisible()
  await page.getByRole("button", { name: "Retry" }).click()
  await expect(
    page.getByRole("heading", { name: "Review your agent" })
  ).toBeVisible()
  expect(retries()).toBe(1)
})

test("at the agents quota the page says so before any typing", async ({
  page,
}) => {
  await signInDemo(page)
  const accountId = await demoAccountId()
  await emptyWorkspace(accountId)
  const { rows } = await pool.query(
    `select p.agents_quota q from plans p
     join accounts a on a.plan = p.name where a.id = $1`,
    [accountId]
  )
  for (let i = 0; i < rows[0].q; i++) {
    await seedAgent(accountId, `Agent ${i}`)
  }
  await page.goto("/agents/new")
  await expect(
    page
      .getByRole("main")
      .getByText(/The agents quota is \d+/)
  ).toBeVisible()
  await expect(page.locator("#prompt")).toHaveCount(0)
})

import { agentsQuotaMessage } from "@/modules/account"
import { createOperatorSession } from "@/modules/operations"

import { violations } from "../support/axe"
import {
  addEvent,
  db,
  demoAccountId,
  pool,
  seedAgent,
  seedConnection,
  seedRunningRun,
} from "../support/stack"
import { expect, test } from "../support/test"

// Every surface in light and dark, with the states that have
// their own markup, has no axe-core violation at WCAG 2.2 AA.
test("every surface and state passes the automated audit", async ({
  page,
}) => {
  test.setTimeout(240_000)
  const found: string[] = []
  const audit = async (path: string, name = path) => {
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme })
      if (path) await page.goto(path)
      await expect(page.locator("main")).toBeVisible()
      // the colour transition after a scheme switch has to be over (it has no event to wait for)
      await page.waitForTimeout(600)
      for (const v of await violations(page)) {
        found.push(`${name} (${scheme}) ${v}`)
      }
    }
  }

  await audit("/sign-in")
  await audit("/operator/sign-in")
  await audit("/privacy")

  // sign-in banners: a refusal named in the address, and sign-ups paused
  // while support has too many open items
  await audit(
    "/sign-in?reason=provider_unavailable",
    "sign-in, provider unavailable"
  )
  await audit(
    "/sign-in?reason=not_allowed",
    "sign-in, identity has no account"
  )
  await pool.query(
    "insert into support_counts (open_items, operator) values (99, 'e2e:audit')"
  )
  try {
    await audit("/sign-in", "sign-in, demo sign-ups paused")
  } finally {
    await pool.query(
      "delete from support_counts where operator = 'e2e:audit'"
    )
  }

  await audit(
    "/sign-in?reason=session_ended",
    "sign-in, session ended"
  )

  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page).toHaveURL("/")
  await audit("/", "dashboard, empty")
  await audit("/agents", "agents, empty")

  const accountId = await demoAccountId()
  const agentId = await seedAgent(
    accountId,
    "Inbox digest",
    [{ app: "mail", actions: ["read_mail"] }]
  )
  const runId = await seedRunningRun(accountId, agentId)
  await addEvent(accountId, runId, 1, "mail.read_mail")
  await pool.query(
    `insert into runs (account_id, agent_id, status, queued_at, started_at, ended_at)
     values ($1, $2, 'failed', now(), now(), now())`,
    [accountId, agentId]
  )

  await audit("/", "dashboard")
  await audit("/agents", "agents")
  await audit("/agents/new")
  await audit(`/agents/${agentId}`, "agent")
  await audit(`/agents/${agentId}/chat`, "chat")
  await audit("/runs")
  await audit(`/runs/${runId}`, "run")
  await audit("/apps")
  await audit("/notifications")
  await audit("/account")

  await page.goto(`/agents/${agentId}`)
  await page.getByRole("tab", { name: "Setup" }).click()
  await page
    .getByRole("button", { name: "Delete agent" })
    .click()
  await expect(page.getByRole("alertdialog")).toBeVisible()
  await audit("", "delete dialog")
  await page.keyboard.press("Escape")

  await page.goto(`/agents/${agentId}`)
  await page.getByRole("tab", { name: "Setup" }).click()
  await page
    .getByRole("button", { name: "Pause agent" })
    .click()
  await expect(
    page.getByText("Paused").first()
  ).toBeVisible()
  await audit("", "agent, paused")

  await seedConnection(accountId, "github")
  await page.goto("/apps")
  await page
    .getByRole("button", { name: "Disconnect GitHub" })
    .click()
  await expect(page.getByRole("alertdialog")).toBeVisible()
  await audit("", "disconnect dialog")

  await page.goto("/account")
  await page
    .getByRole("button", { name: "Delete account" })
    .click()
  await expect(page.getByRole("alertdialog")).toBeVisible()
  await audit("", "delete account dialog")

  // create agent: the reasoning service is not in the stack, so the answers
  // of the creation route are scripted in the browser; the screen is drawn
  // from the session the route returns
  const draft = {
    name: "Inbox digest",
    description: "A morning summary of the inbox",
    objective: "Summarise the inbox",
    instructions: "Read the inbox and summarise it.",
    outputFormat: "Summary: text",
    schedule: { kind: "manual" },
    skills: [{ app: "mail", actions: ["read_mail"] }],
    assumptions: ["Only unread mail counts"],
    unsupportedApps: ["fax"],
  }
  const creation = async (
    reply:
      { status: number; body: object } | "never answers",
    waitFor: () => Promise<void>
  ) => {
    await page.route(
      "**/api/v1/creation-sessions",
      async (route) => {
        if (reply === "never answers") return
        await route.fulfill({
          status: reply.status,
          contentType: "application/json",
          body: JSON.stringify(reply.body),
        })
      }
    )
    await page.goto("/agents/new")
    await page
      .locator("#prompt")
      .fill("Summarise my inbox every morning")
    await page
      .getByRole("button", { name: "Continue" })
      .click()
    await waitFor()
  }
  await creation(
    {
      status: 201,
      body: {
        id: "00000000-0000-4000-8000-000000000001",
        status: "clarifying",
        question: {
          text: "Which mail should it read?",
          options: ["Unread mail", "All mail"],
          number: 1,
          of: 3,
        },
      },
    },
    () =>
      expect(
        page.getByText("Which mail should it read?")
      ).toBeVisible()
  )
  await audit("", "create agent, clarifying question")
  await page.getByLabel("Something else").click()
  await expect(page.locator("#other")).toBeVisible()
  await audit("", "create agent, own answer")
  await creation("never answers", () =>
    expect(page.getByText("Preparing…")).toBeVisible()
  )
  await audit("", "create agent, writing the draft")
  await creation(
    {
      status: 201,
      body: {
        id: "00000000-0000-4000-8000-000000000002",
        status: "failed",
      },
    },
    () =>
      expect(
        page.getByText("The draft could not be prepared")
      ).toBeVisible()
  )
  await audit("", "create agent, could not write a draft")
  await creation(
    {
      status: 403,
      body: {
        code: "invalid_request",
        message: agentsQuotaMessage(5),
      },
    },
    () =>
      expect(
        page.getByText(agentsQuotaMessage(5))
      ).toBeVisible()
  )
  await audit("", "create agent, agent limit")

  // draft review, from a scripted draft
  await creation(
    {
      status: 201,
      body: {
        id: "00000000-0000-4000-8000-000000000003",
        status: "draft_ready",
        draft,
      },
    },
    () =>
      expect(
        page.getByRole("heading", {
          name: "Review your agent",
        })
      ).toBeVisible()
  )
  await expect(
    page.getByText("Not connected").first()
  ).toBeVisible()
  await audit("", "draft review")
  await page.unroute("**/api/v1/creation-sessions")

  // run states: queued (a run with no job, so no worker takes it),
  // cancelled and live updates interrupted
  const queuedAgent = await seedAgent(
    accountId,
    "Queued reader"
  )
  const { rows: queued } = await pool.query(
    `insert into runs (account_id, agent_id) values ($1, $2) returning id`,
    [accountId, queuedAgent]
  )
  await page.goto(`/runs/${queued[0].id}`)
  await expect(
    page.getByText("Queued", { exact: true }).first()
  ).toBeVisible()
  await audit("", "run, queued")
  const { rows: cancelled } = await pool.query(
    `insert into runs (account_id, agent_id, status, queued_at, started_at, ended_at)
     values ($1, $2, 'cancelled', now(), now(), now()) returning id`,
    [accountId, agentId]
  )
  await page.goto(`/runs/${cancelled[0].id}`)
  await expect(
    page.getByText("This run was cancelled.")
  ).toBeVisible()
  await audit("", "run, cancelled")
  await page.route("**/api/v1/runs/*/stream", (route) =>
    route.abort()
  )
  await page.goto(`/runs/${runId}`)
  await expect(
    page.getByText(/The connection was lost/)
  ).toBeVisible()
  await audit("", "run, live updates interrupted")
  await page.unroute("**/api/v1/runs/*/stream")

  // agent: the schedule being edited
  await page.goto(`/agents/${agentId}`)
  await page.getByRole("tab", { name: "Setup" }).click()
  // the controls are not live until hydration, so the click is repeated
  await expect(async () => {
    await page
      .getByRole("radio", { name: "Weekly" })
      .click()
    await expect(page.locator("#time")).toBeVisible({
      timeout: 2_000,
    })
  }).toPass()
  await audit("", "agent, schedule editing")

  // chat: a conversation, then the answer a missing reasoning service gives
  // (the agent of the paused state would answer differently)
  await page.goto(`/agents/${queuedAgent}/chat`)
  // the field is not live until hydration, so the send is repeated
  await expect(async () => {
    await page
      .getByRole("textbox", { name: "Message" })
      .fill("Please send a message to the team")
    await page.getByRole("button", { name: "Send" }).click()
    await expect(
      page.getByText(/nothing was changed/)
    ).toBeVisible({ timeout: 3_000 })
  }).toPass()
  await audit("", "chat, conversation")
  await page
    .getByRole("textbox", { name: "Message" })
    .fill("What is your objective?")
  await page.getByRole("button", { name: "Send" }).click()
  await expect(
    page.getByRole("alert").filter({
      hasText: "reasoning service",
    })
  ).toBeVisible()
  await audit("", "chat, service not available")

  // apps: the banner after a connection, without and with an agent
  // that works again
  await page.goto("/apps?connected=github")
  await expect(page.getByText("Connected.")).toBeVisible()
  await audit("", "apps, connected banner")
  const watcherId = await seedAgent(
    accountId,
    "Repo watcher",
    [{ app: "github", actions: ["read_repo"] }]
  )
  await page.goto("/apps?connected=github")
  await expect(
    page.getByRole("button", { name: "Run it now" })
  ).toBeVisible()
  await audit("", "apps, agents work again")

  // run: failed after a step worked
  const partlyId = await seedRunningRun(
    accountId,
    watcherId
  )
  await addEvent(accountId, partlyId, 1, "mail.read_mail")
  await pool.query(
    `update runs set status = 'failed', ended_at = now(),
       failure_reason = 'step_failed',
       failure_explanation = 'The second step could not finish.'
     where id = $1`,
    [partlyId]
  )
  await page.goto(`/runs/${partlyId}`)
  await expect(
    page.getByText("Partly completed")
  ).toBeVisible()
  await audit("", "run, partly completed")

  // agents: the menu of a card, then its delete confirmation
  await page.goto("/agents")
  await expect(async () => {
    await page
      .getByRole("button", {
        name: "Menu for Inbox digest",
      })
      .click()
    await expect(
      page.getByRole("menuitem", { name: "Delete agent" })
    ).toBeVisible({ timeout: 2_000 })
  }).toPass()
  await audit("", "agents, card menu open")
  await page
    .getByRole("menuitem", { name: "Delete agent" })
    .click()
  await expect(page.getByRole("alertdialog")).toBeVisible()
  await audit("", "agents, delete confirmation")
  await page.keyboard.press("Escape")

  // the account menu, open
  await expect(async () => {
    const item = page.getByRole("menuitem", {
      name: "Account",
    })
    if (!(await item.isVisible())) {
      await page
        .getByRole("button", { name: /^Account/ })
        .first()
        .click()
    }
    await expect(item).toBeVisible({ timeout: 2_000 })
  }).toPass()
  await audit("", "account menu open")
  await page.keyboard.press("Escape")

  // agent setup: the leaving dialog, with unsaved edits
  await page.goto(`/agents/${agentId}`)
  await page.getByRole("tab", { name: "Setup" }).click()
  await expect(async () => {
    await page.getByLabel("Name").fill("Edited digest")
    await page
      .getByRole("link", { name: "Agents" })
      .first()
      .click()
    await expect(page.getByRole("alertdialog")).toBeVisible(
      {
        timeout: 2_000,
      }
    )
  }).toPass()
  await audit("", "agent, leaving dialog")
  await page.keyboard.press("Escape")

  // create agent: the account holds three agents, the agents quota
  await audit("/agents/new", "create agent, quota used")

  // the operator console has its own session, made through the module
  await page.context().addCookies([
    {
      name: "operator_session",
      value: await createOperatorSession(db, "e2e:audit"),
      url: "http://localhost:3000",
    },
  ])
  await audit(
    `/operator?q=${accountId}`,
    "operator console"
  )

  // one list per surface and state, so a failure names where it is
  expect(found.join("\n")).toBe("")
})

// The key journey works from the keyboard alone: reach the demo
// sign-in with Tab, activate it with Enter, open the delete dialog, start on the
// safe choice, close it with Escape and get focus back.
test("the sign-in and the delete dialog work from the keyboard", async ({
  page,
}) => {
  await page.goto("/sign-in")
  const demo = page.getByRole("button", {
    name: "Try the demo",
  })
  for (
    let i = 0;
    i < 10 &&
    !(await demo.evaluate(
      (e) => e === document.activeElement
    ));
    i++
  ) {
    await page.keyboard.press("Tab")
  }
  await expect(demo).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL("/")

  const agentId = await seedAgent(
    await demoAccountId(),
    "Inbox digest"
  )
  await page.goto(`/agents/${agentId}`)
  await page.getByRole("tab", { name: "Setup" }).click()
  const remove = page.getByRole("button", {
    name: "Delete agent",
  })
  await remove.focus()
  await page.keyboard.press("Enter")
  const dialog = page.getByRole("alertdialog")
  await expect(dialog).toBeVisible()
  // focus lands on the safe choice
  await expect(
    dialog.getByRole("button", { name: "Keep agent" })
  ).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(remove).toBeFocused()
})

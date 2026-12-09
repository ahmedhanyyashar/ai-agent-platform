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

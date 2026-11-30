import {
  demoAccountId,
  pool,
  seedAgent,
} from "../support/stack"
import { expect, test } from "../support/test"

// SL-23: the dashboard shows what needs attention, counts, the briefing,
// the latest results and the upcoming runs, each linking to its agent or run.
test("the dashboard summarises the runs of the account", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(
    page.getByText("No agents yet")
  ).toBeVisible()

  const accountId = await demoAccountId()
  const needy = await seedAgent(accountId, "Needs GitHub", [
    { app: "github", actions: ["list_issues"] },
  ])
  const good = await seedAgent(accountId, "Daily digest")
  const bad = await seedAgent(accountId, "Broken report")
  await pool.query(
    `insert into runs (account_id, agent_id, status, ended_at)
     values ($1, $2, 'completed', now())`,
    [accountId, good]
  )
  await pool.query(
    `insert into results (run_id, account_id, sections)
     select id, account_id, '[]'::jsonb from runs where agent_id = $1`,
    [good]
  )
  await pool.query(
    `insert into runs (account_id, agent_id, status, ended_at, failure_reason, failure_explanation)
     values ($1, $2, 'failed', now(), 'service_error', 'A platform service was unavailable during this run.')`,
    [accountId, bad]
  )
  const scheduled = await page.request.put(
    `/api/v1/agents/${good}/schedule`,
    {
      // a browser sends its origin; the API refuses requests without it
      headers: { origin: "http://localhost:3000" },
      data: { schedule: { kind: "daily", time: "09:00" } },
    }
  )
  expect(scheduled.ok()).toBe(true)

  await page.goto("/")
  await expect(
    page.getByText("Needs connection")
  ).toBeVisible()
  await expect(
    page.getByRole("link", { name: "Needs GitHub" })
  ).toHaveAttribute("href", `/agents/${needy}`)
  await expect(
    page.getByText("Failed", { exact: true })
  ).toBeVisible()
  await expect(
    page.getByText("Completed 1 | Failed 1")
  ).toBeVisible()
  await expect(
    page.getByText("Agents with a schedule: 1")
  ).toBeVisible()
  await expect(
    page.getByText(
      "Broken report failed: A platform service"
    )
  ).toBeVisible()
  await expect(
    page.getByRole("heading", { name: "Latest results" })
  ).toBeVisible()
  await expect(
    page.getByRole("link", { name: "Daily digest" }).first()
  ).toBeVisible()

  await page
    .getByRole("link", { name: "Broken report" })
    .first()
    .click()
  await expect(page).toHaveURL(/\/runs\//)
})

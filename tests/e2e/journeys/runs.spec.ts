import {
  addEvent,
  demoAccountId,
  emptyWorkspace,
  pool,
  seedAgent,
  seedRunningRun,
} from "../support/stack"
import { expect, test } from "../support/test"

// A run is followed live, survives a lost connection,
// fails with its panel and a notification, and a running run is cancelled.
test.describe("runs", () => {
  test("a no-op run completes with its events and appears in the runs list", async ({
    page,
  }) => {
    await page.goto("/sign-in")
    await page
      .getByRole("button", { name: "Try the demo" })
      .click()
    await expect(page).toHaveURL("/")
    const accountId = await demoAccountId()
    await emptyWorkspace(accountId)
    // the skeleton agent performs the no-op action without a reasoning
    // service
    const { rows } = await pool.query(
      "insert into agents (account_id, name) values ($1, 'No-op agent') returning id",
      [accountId]
    )
    const started = await page.request.post(
      "/api/v1/runs",
      {
        // a browser sends its origin; the API refuses requests without it
        headers: { origin: "http://localhost:3000" },
        data: { agentId: rows[0].id },
      }
    )
    await page.goto(`/runs/${(await started.json()).id}`)
    await expect(page).toHaveURL(/\/runs\/[0-9a-f-]{36}/)
    await expect(
      page.getByText("Completed", { exact: true })
    ).toBeVisible()
    await expect(
      page.getByText("fake.noop").first()
    ).toBeVisible()

    await page.goto("/runs?status=completed")
    await expect(
      page.getByText("Manual").first()
    ).toBeVisible()
    await page.goto("/runs?status=failed")
    await expect(
      page.getByText(
        "Runs appear here once an agent has run."
      )
    ).toBeVisible()
  })

  test("events resume after the connection drops", async ({
    page,
    context,
  }) => {
    await page.goto("/sign-in")
    await page
      .getByRole("button", { name: "Try the demo" })
      .click()
    await expect(page).toHaveURL("/")
    const accountId = await demoAccountId()
    const agentId = await seedAgent(accountId, "Watcher")
    const runId = await seedRunningRun(accountId, agentId)
    await addEvent(accountId, runId, 1, "first.step")

    await page.goto(`/runs/${runId}`)
    await expect(page.getByText("first.step")).toBeVisible()
    await context.setOffline(true)
    await addEvent(accountId, runId, 2, "second.step")
    await context.setOffline(false)
    await expect(page.getByText("second.step")).toBeVisible(
      {
        timeout: 30_000,
      }
    )
    await expect(page.getByText("first.step")).toHaveCount(
      1
    )

    await page
      .getByRole("button", { name: "Cancel run" })
      .click()
    await expect(
      page.getByText("Cancelled", { exact: true })
    ).toBeVisible()
    await expect(page.getByText("first.step")).toBeVisible()
  })

  test("a failed run shows its panel, notifies until viewed, and is listed", async ({
    page,
  }) => {
    await page.goto("/sign-in")
    await page
      .getByRole("button", { name: "Try the demo" })
      .click()
    await expect(page).toHaveURL("/")
    const accountId = await demoAccountId()
    await emptyWorkspace(accountId)
    const agentId = await seedAgent(accountId, "Reporter")
    // a configured agent fails with service_error without a reasoning service
    await page.goto(`/agents/${agentId}`)
    const started = await page.request.post(
      "/api/v1/runs",
      {
        // a browser sends its origin; the API refuses requests without it
        headers: { origin: "http://localhost:3000" },
        data: { agentId },
      }
    )
    const { id } = await started.json()
    await expect
      .poll(async () => {
        const run = await page.request.get(
          `/api/v1/runs/${id}`
        )
        return (await run.json()).status
      })
      .toBe("failed")

    await page.goto("/notifications")
    await expect(page.getByText("Run failed")).toBeVisible()
    await expect(
      page.getByRole("link", {
        name: /Notifications, 1 new/,
      })
    ).toBeVisible()
    await page
      .getByRole("link", { name: "Open run" })
      .click()
    await expect(
      page.getByText("Failed", { exact: true })
    ).toBeVisible()
    await expect(
      page.getByText(/platform service was unavailable/)
    ).toBeVisible()
    await page.goto("/notifications")
    await expect(
      page.getByRole("link", {
        name: /Notifications, 0 new/,
      })
    ).toBeVisible()

    await page.goto("/runs?status=failed")
    await expect(
      page.getByText("Configuration version 1")
    ).toBeVisible()
  })
})

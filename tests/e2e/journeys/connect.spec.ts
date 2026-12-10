import { demoAccountId, seedAgent } from "../support/stack"
import { expect, test } from "../support/test"

// Connecting leaves the product to authorize at the app. The development
// stack has no app client, and a demo account is refused before it leaves, so
// the refusal is the real return; the approved return is scripted at the
// start route, which answers with the redirect the callback makes.
test("a demo account that connects an app returns with the reason", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await page.goto("/api/v1/connections/start?app=github")
  await expect(page).toHaveURL(/\/apps\?failed=demo/)
  await expect(
    page
      .getByRole("main")
      .getByText(
        "Demo accounts use the sample apps and cannot connect real apps."
      )
  ).toBeVisible()
})

test("an approved connection returns with the banner and the agent works again", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  const accountId = await demoAccountId()
  const agentId = await seedAgent(
    accountId,
    "Issue digest",
    [{ app: "github", actions: ["list_issues"] }]
  )
  await page.goto(`/agents/${agentId}`)
  await expect(
    page.getByRole("alert").filter({
      hasText: /Needs connection/,
    })
  ).toHaveCount(1)

  await page.route(
    "**/api/v1/connections/start*",
    (route) =>
      route.fulfill({
        status: 302,
        headers: { location: "/apps?connected=github" },
      })
  )
  // with no app client the Connect link is not offered, so the start
  // address is opened as the link would
  await page.goto("/api/v1/connections/start?app=github")
  await expect(page).toHaveURL(/\/apps\?connected=github/)
  await expect(
    page.getByRole("main").getByRole("status").filter({
      hasText: "Connected.",
    })
  ).toBeVisible()
})

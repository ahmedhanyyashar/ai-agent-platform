import { demoAccountId, seedAgent } from "../support/stack"
import { expect, test } from "../support/test"

// Chat says it only reads, declines a write request and points to
// running the agent, and answers a question only with a reasoning service,
// which the development stack does not have.
test("chat declines a write request and reports a missing service for a question", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page).toHaveURL("/")
  const agentId = await seedAgent(
    await demoAccountId(),
    "Inbox digest"
  )

  await page.goto(`/agents/${agentId}`)
  await page.getByRole("tab", { name: "Chat" }).click()
  await expect(
    page.getByText(/Chat only reads from your apps/)
  ).toBeVisible()

  await page
    .getByRole("textbox", { name: "Message" })
    .fill("Please send a message to the team")
  await page.getByRole("button", { name: "Send" }).click()
  await expect(
    page.getByText(/nothing was changed/)
  ).toBeVisible()
  await expect(
    page.getByText(/use Run now/).last()
  ).toBeVisible()

  await page
    .getByRole("textbox", { name: "Message" })
    .fill("What is your objective?")
  await page.getByRole("button", { name: "Send" }).click()
  await expect(
    page.getByRole("alert").filter({
      hasText: "reasoning service",
    })
  ).toContainText("reasoning service is not available")
  await expect(
    page.getByRole("textbox", { name: "Message" })
  ).toHaveValue("What is your objective?")
})

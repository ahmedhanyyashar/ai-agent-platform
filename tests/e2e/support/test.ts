import { test as base } from "@playwright/test"

import { clearDemoAccounts } from "./stack"

export { expect } from "@playwright/test"

// every journey starts with no demo account, so the sign-in limit holds
export const test = base.extend<{ clean: void }>({
  clean: [
    async ({}, use) => {
      await clearDemoAccounts()
      await use()
    },
    { auto: true },
  ],
})

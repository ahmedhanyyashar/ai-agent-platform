import { createRequire } from "node:module"

import type { Page } from "@playwright/test"

const axePath = createRequire(import.meta.url).resolve(
  "axe-core/axe.min.js"
)

// The violations axe-core finds on the page as it stands, at WCAG 2.2 AA
// (NFR-12); each is "rule: selector".
export async function violations(page: Page) {
  await page.addScriptTag({ path: axePath })
  const found = await page.evaluate(async () => {
    const axe = (
      window as unknown as {
        axe: {
          run: (
            context: Document,
            options: object
          ) => Promise<{
            violations: {
              id: string
              nodes: { target: unknown[] }[]
            }[]
          }>
        }
      }
    ).axe
    const result = await axe.run(document, {
      runOnly: {
        type: "tag",
        values: [
          "wcag2a",
          "wcag2aa",
          "wcag21a",
          "wcag21aa",
          "wcag22aa",
        ],
      },
    })
    return result.violations.flatMap((v) =>
      v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}`)
    )
  })
  return found
}

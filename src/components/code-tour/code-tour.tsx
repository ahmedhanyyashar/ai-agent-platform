import { readFile } from "node:fs/promises"
import path from "node:path"

import { highlight } from "codehike/code"

import { excerpt } from "@/lib/code-tour/excerpt"

import { CodeTourView } from "./code-tour-view"
import { runSteps } from "./steps"

// Reads and highlights the source while the page is built.
export async function CodeTour() {
  const steps = await Promise.all(
    runSteps.map(async (step) => {
      const source = await readFile(
        path.join(
          /*turbopackIgnore: true*/ process.cwd(),
          step.file
        ),
        "utf8"
      )
      const { code, line } = excerpt(
        step.file,
        source,
        step.from,
        step.to
      )
      return {
        title: step.title,
        body: step.body,
        place: `${step.file}:${line}`,
        code: await highlight(
          {
            value: code,
            lang: step.file.endsWith("x") ? "tsx" : "ts",
            meta: "",
          },
          // colours are CSS variables, so both themes read one output
          "github-from-css"
        ),
      }
    })
  )
  return <CodeTourView steps={steps} />
}

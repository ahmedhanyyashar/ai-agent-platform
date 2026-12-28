"use client"

import type { HighlightedCode } from "codehike/code"
import {
  Selectable,
  SelectionProvider,
  useSelectedIndex,
} from "codehike/utils/selection"

import { Code } from "./code"

import "./code-tour.css"

export type ShownStep = {
  title: string
  body: string
  place: string
  code: HighlightedCode
}

// The steps scroll on one side while the code of the current one stays in
// view on the other. A narrow screen shows each step's code under it.
export function CodeTourView({
  steps,
}: {
  steps: ShownStep[]
}) {
  return (
    <SelectionProvider className="code-tour not-prose grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      {/* the space below lets the last step reach the middle of the
          window, which is where scrolling selects a step */}
      <ol className="flex min-w-0 flex-col gap-4 lg:pb-[max(0px,calc(50vh-14rem))]">
        {steps.map((step, index) => (
          <li key={step.title}>
            <Selectable
              index={index}
              selectOn={["click", "scroll"]}
              className="flex flex-col gap-2 rounded-xl border p-4 transition-colors data-[selected=true]:border-primary data-[selected=true]:bg-muted lg:min-h-48"
            >
              <h2 className="text-base">
                <button type="button" className="text-left">
                  {index + 1}. {step.title}
                </button>
              </h2>
              <p className="text-muted-foreground">
                {step.body}
              </p>
              <div className="min-w-0 lg:hidden">
                <Code step={step} />
              </div>
            </Selectable>
          </li>
        ))}
      </ol>
      <div className="hidden min-w-0 lg:block">
        <div className="sticky top-8">
          <Current steps={steps} />
        </div>
      </div>
    </SelectionProvider>
  )
}

function Current({ steps }: { steps: ShownStep[] }) {
  const [selected] = useSelectedIndex()
  return <Code step={steps[selected]!} />
}

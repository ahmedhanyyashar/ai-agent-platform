"use client"

import { Pre } from "codehike/code"

import type { ShownStep } from "./code-tour-view"
import { tokenTransitions } from "./token-transitions"

// One excerpt with where it lives. The same element shows the next excerpt,
// so the tokens the two share move to their new places.
export function Code({ step }: { step: ShownStep }) {
  return (
    <figure className="overflow-hidden rounded-xl border bg-card">
      <figcaption className="border-b px-4 py-2 font-mono text-xs break-all text-muted-foreground">
        {step.place}
      </figcaption>
      <Pre
        code={step.code}
        handlers={[tokenTransitions]}
        className="m-0 max-h-[70vh] overflow-auto p-4 text-xs leading-relaxed"
        style={step.code.style}
        tabIndex={0}
        aria-label={`Code of ${step.title}`}
      />
    </figure>
  )
}

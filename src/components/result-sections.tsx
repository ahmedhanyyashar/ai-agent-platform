"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type {
  ResultSection,
  RunResult,
} from "@/lib/contracts"

// Long sections show their start with an expand control.
const collapsedLines = 8

function Collapsible({
  long,
  children,
  label,
}: {
  long: boolean
  children: React.ReactNode
  label: string
}) {
  const [open, setOpen] = useState(!long)
  return (
    <>
      <div
        className={
          open ? undefined : "max-h-40 overflow-hidden"
        }
      >
        {children}
      </div>
      {long ? (
        <Button
          type="button"
          variant="outline"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? `Collapse ${label}` : `Expand ${label}`}
        </Button>
      ) : null}
    </>
  )
}

function Body({ section }: { section: ResultSection }) {
  switch (section.type) {
    case "text":
      return (
        <Collapsible
          long={
            section.value.split("\n").length >
            collapsedLines
          }
          label={section.name}
        >
          <p className="whitespace-pre-wrap">
            {section.value}
          </p>
        </Collapsible>
      )
    case "list":
      return (
        <Collapsible
          long={section.value.length > collapsedLines}
          label={section.name}
        >
          <ul className="list-disc pl-5">
            {section.value.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </Collapsible>
      )
    case "table":
      return (
        <Collapsible
          long={section.value.rows.length > collapsedLines}
          label={section.name}
        >
          {/* a wide table scrolls in its own box, by keyboard too */}
          <div
            className="overflow-x-auto"
            role="region"
            aria-label={section.name}
            tabIndex={0}
          >
            <table>
              <thead>
                <tr>
                  {section.value.columns.map((c) => (
                    <th
                      key={c}
                      scope="col"
                      className="pr-4 text-left"
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {section.value.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j} className="pr-4">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Collapsible>
      )
    case "links":
      return (
        <ul className="flex flex-col gap-1">
          {section.value.map((link) => (
            <li key={link.url}>
              <a href={link.url} className="underline">
                {link.title}
              </a>
              {link.app ? ` (${link.app})` : null}
            </li>
          ))}
        </ul>
      )
  }
}

// One named section of a result, as the run page and the home show it.
export function SectionView({
  section,
}: {
  section: ResultSection
}) {
  return (
    <section className="flex flex-col gap-2">
      <h3>{section.name}</h3>
      <Body section={section} />
    </section>
  )
}

// The result as typed sections, then the items the run
// produced in apps, each with its app and a link.
export function ResultSections({
  result,
}: {
  result: RunResult
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Result</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {result.sections.map((section) => (
          <SectionView
            key={section.name}
            section={section}
          />
        ))}
        {result.references.length ? (
          <section className="flex flex-col gap-2">
            <h3>Items produced</h3>
            <ul className="flex flex-col gap-1">
              {result.references.map((ref) => (
                <li key={ref.url}>
                  {ref.app}:{" "}
                  <a href={ref.url} className="underline">
                    {ref.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </CardContent>
    </Card>
  )
}

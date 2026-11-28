import { z } from "zod"

// ENT-9: the typed sections of an output format (the glossary's "output
// format": ordered named sections, each text, list, table or links).
export const sectionType = z.enum([
  "text",
  "list",
  "table",
  "links",
])
export type SectionType = z.infer<typeof sectionType>

export type OutputSection = {
  name: string
  type: SectionType
}

const link = z.object({
  title: z.string().min(1),
  url: z.url(),
  app: z.string().optional(),
})

export const sectionValue = {
  text: z.string().min(1),
  list: z.array(z.string()).min(1),
  table: z.object({
    columns: z.array(z.string()).min(1),
    rows: z.array(z.array(z.string())),
  }),
  links: z.array(link).min(1),
} as const

// An item the run produced in an app, shown with its app and a link
// (FR-56).
export const outputReference = z.object({
  app: z.string().min(1),
  title: z.string().min(1),
  url: z.url(),
})
export type OutputReference = z.infer<
  typeof outputReference
>

export const resultSection = z.discriminatedUnion("type", [
  z.object({
    name: z.string(),
    type: z.literal("text"),
    value: sectionValue.text,
  }),
  z.object({
    name: z.string(),
    type: z.literal("list"),
    value: sectionValue.list,
  }),
  z.object({
    name: z.string(),
    type: z.literal("table"),
    value: sectionValue.table,
  }),
  z.object({
    name: z.string(),
    type: z.literal("links"),
    value: sectionValue.links,
  }),
])
export type ResultSection = z.infer<typeof resultSection>

export const runResult = z.object({
  sections: z.array(resultSection),
  references: z.array(outputReference),
})
export type RunResult = z.infer<typeof runResult>

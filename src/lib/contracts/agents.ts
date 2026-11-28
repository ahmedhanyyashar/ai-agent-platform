import { z } from "zod"

import { scheduleInput } from "./schedule"

const required = (field: string) =>
  z
    .string({ error: `${field} is required.` })
    .trim()
    .min(1, `${field} is required.`)

// BR-5: name, objective, instructions and output format are required.
export const agentInput = z.object({
  name: required("name"),
  image: z.string().trim().min(1).nullish(),
  description: z.string().trim().default(""),
  objective: required("objective"),
  instructions: required("instructions"),
  outputFormat: required("outputFormat"),
  skills: z
    .array(
      z.object({
        app: z.string().min(1),
        actions: z.array(z.string().min(1)).min(1),
      })
    )
    .default([]),
  // "manual" until scheduling gives it a structure (SL-15)
  schedule: scheduleInput,
})
export type AgentInput = z.infer<typeof agentInput>

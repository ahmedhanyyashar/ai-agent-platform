import { z } from "zod"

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
})
export type AgentInput = z.infer<typeof agentInput>

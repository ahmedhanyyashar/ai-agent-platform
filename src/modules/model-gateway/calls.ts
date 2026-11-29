import { tool, type ToolSet } from "ai"
import { z } from "zod"

import type { ActionDefinition } from "./types"

// Provider tool names allow letters, digits, underscores and dashes, while
// actions are named `app.action`.
const separator = "__"
export const toolName = (action: string) =>
  action.replace(".", separator)
export const actionName = (name: string) =>
  name.replace(separator, ".")

// The actions a call may request, as tools without an executor: the model
// asks, and the runtime has the action gateway perform and journal it.
export function toolsFor(
  actions: ActionDefinition[]
): ToolSet {
  return Object.fromEntries(
    actions.map((a) => [
      toolName(a.name),
      tool({
        description: a.description,
        inputSchema: z.looseObject({}),
      }),
    ])
  )
}

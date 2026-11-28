// BR-18, FR-59: chat only reads. A message that asks for a create, change,
// delete or send action is declined before any model is asked, so nothing
// can reach an app from chat.
// ponytail: a keyword heuristic on the opening of the message; a question
// that merely mentions a verb ("did you send it?") still goes to the model.
// Replace with a classifier if declines prove wrong in use.
const verbs =
  "send|create|delete|remove|change|update|post|write|reply|comment|move|archive|publish|submit|edit|add|forward|close|merge|rename|schedule"

const request = new RegExp(
  `^\\s*(?:(?:please|can you|could you|would you|will you|go ahead and|just)\\s+)*(?:${verbs})\\b`,
  "i"
)

export function isWriteRequest(message: string) {
  return request.test(message)
}

export const declineMessage =
  "Chat only reads from your apps, so I have not done that and nothing was changed. To have the agent do it, use Run now on the agent page."

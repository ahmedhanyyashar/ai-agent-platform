import type { Schedule } from "@/lib/contracts"

// FR-96, D-21: four ready-made prompts that start a creation session. Each
// runs on the sample workspace, so a visitor can create, run and read a
// result without connecting anything (FR-97). `reference` is the draft the
// prompt is expected to produce; the draft evaluation uses it.
export type Template = {
  id: string
  name: string
  prompt: string
  reference: {
    name: string
    description: string
    objective: string
    instructions: string
    outputFormat: string
    schedule: Schedule
    skills: { app: string; actions: string[] }[]
  }
}

export const templates: Template[] = [
  {
    id: "inbox-digest",
    name: "Inbox digest",
    prompt:
      "Every weekday morning, read my inbox and summarise what needs my attention.",
    reference: {
      name: "Inbox digest",
      description: "A short morning summary of the inbox.",
      objective:
        "Tell me what in my inbox needs attention.",
      instructions:
        "Read the inbox, summarise it, and list the messages that need a reply or action.",
      outputFormat: "Summary: text\nNeeds attention: list",
      schedule: { kind: "daily", time: "08:00" },
      skills: [{ app: "mail", actions: ["read_mail"] }],
    },
  },
  {
    id: "meeting-notes",
    name: "Meeting notes",
    prompt:
      "After each meeting, turn my meeting notes document into a list of decisions and action items.",
    reference: {
      name: "Meeting notes",
      description:
        "Decisions and action items from the notes.",
      objective:
        "Extract decisions and action items from meeting notes.",
      instructions:
        "Find the meeting notes among the documents, read them, and list the decisions and the action items.",
      outputFormat: "Decisions: list\nAction items: list",
      schedule: { kind: "manual" },
      skills: [
        {
          app: "documents",
          actions: ["list_documents", "read_document"],
        },
      ],
    },
  },
  {
    id: "channel-digest",
    name: "Channel digest",
    prompt:
      "Each afternoon, summarise the team chat channel and list anything I should reply to.",
    reference: {
      name: "Channel digest",
      description: "A summary of the team channel.",
      objective:
        "Keep me up to date with the team channel.",
      instructions:
        "Read the channel messages, summarise them, and list what needs my reply.",
      outputFormat: "Summary: text\nTo reply: list",
      schedule: { kind: "daily", time: "16:00" },
      skills: [{ app: "chat", actions: ["read_messages"] }],
    },
  },
  {
    id: "weekly-report",
    name: "Weekly report",
    prompt:
      "Every Friday, write a weekly report from my inbox and the roadmap document and save it as a document.",
    reference: {
      name: "Weekly report",
      description: "A weekly report saved as a document.",
      objective: "Write the weekly report and save it.",
      instructions:
        "Read the inbox and the roadmap document, write the report, and create a document with it.",
      outputFormat: "Report: text\nHighlights: list",
      schedule: {
        kind: "weekly",
        days: [4],
        time: "16:00",
      },
      skills: [
        { app: "mail", actions: ["read_mail"] },
        {
          app: "documents",
          actions: ["read_document", "create_document"],
        },
      ],
    },
  },
]

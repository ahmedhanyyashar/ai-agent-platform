// The seeded content of the sample apps. Every account sees the same data,
// so a run on the sample workspace is repeatable.
export const mailbox = [
  {
    id: "m1",
    from: "ana@example.com",
    subject: "Quarterly planning",
    received: "2026-11-24T09:12:00Z",
    body: "Can we move the planning meeting to Thursday?",
  },
  {
    id: "m2",
    from: "billing@example.com",
    subject: "Invoice 1042",
    received: "2026-11-25T14:03:00Z",
    body: "Your invoice is ready and due on December 9.",
  },
  {
    id: "m3",
    from: "sam@example.com",
    subject: "Release notes review",
    received: "2026-11-26T16:45:00Z",
    body: "Please review the release notes before Friday.",
  },
]

export const documents = [
  {
    id: "d1",
    title: "Roadmap",
    text: "Q4: onboarding, billing. Q1: reporting, integrations.",
  },
  {
    id: "d2",
    title: "Meeting notes 24 Nov",
    text: "Decided to move planning to Thursday. Ana owns the agenda.",
  },
]

export const channel = [
  {
    id: "c1",
    author: "sam",
    text: "Standup in ten minutes.",
  },
  {
    id: "c2",
    author: "ana",
    text: "Roadmap doc is updated.",
  },
  {
    id: "c3",
    author: "lee",
    text: "Invoice 1042 is approved.",
  },
]

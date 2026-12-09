import { describe, expect, it } from "vitest"

import prompts from "./draft-prompts.json"
import {
  acceptedShare,
  scoreDraft,
  type CatalogApps,
  type ReferencePrompt,
} from "./draft-rubric"

const catalog: CatalogApps = [
  {
    app: "github",
    actions: ["list_issues", "comment_on_issue"],
  },
  { app: "mail", actions: ["read_mail", "send_mail"] },
]
const expected: ReferencePrompt = {
  id: "t",
  prompt: "Mail me the open issues each morning.",
  apps: ["github", "mail"],
  unsupported: ["calendar"],
  schedule: "daily",
}
const good = {
  name: "Issue digest",
  description: "",
  objective: "Mail the open issues",
  instructions: "List issues, then send a mail",
  outputFormat: "A short list",
  schedule: { kind: "daily", time: "08:00" },
  skills: [
    { app: "github", actions: ["list_issues"] },
    { app: "mail", actions: ["send_mail"] },
  ],
  unsupportedApps: ["calendar"],
}

describe("draft rubric", () => {
  it("accepts a complete draft whose skills match the apps", () => {
    expect(scoreDraft(good, expected, catalog)).toEqual({
      accepted: true,
      failures: [],
    })
  })

  it.each([
    ["no draft", null, "no draft"],
    [
      "a blank required field",
      { ...good, objective: " " },
      "incomplete field objective",
    ],
    [
      "a missing required field",
      { ...good, outputFormat: undefined },
      "incomplete field outputFormat",
    ],
    [
      "the wrong schedule kind",
      { ...good, schedule: { kind: "manual" } },
      "schedule is manual, expected daily",
    ],
    [
      "an invalid schedule",
      { ...good, schedule: { kind: "daily", time: "8am" } },
      "incomplete field schedule",
    ],
    [
      "a skill app outside the catalog",
      {
        ...good,
        skills: [
          ...good.skills,
          { app: "jira", actions: ["x"] },
        ],
      },
      "skill app jira is not in the catalog",
    ],
    [
      "an action the app lacks",
      {
        ...good,
        skills: [
          { app: "github", actions: ["merge"] },
          good.skills[1],
        ],
      },
      "skill action github.merge does not exist",
    ],
    [
      "a missing app skill",
      { ...good, skills: [good.skills[0]] },
      "skills cover [github], expected [github, mail]",
    ],
    [
      "an unnamed unsupported app",
      { ...good, unsupportedApps: [] },
      "unsupported apps named [], expected [calendar]",
    ],
  ])("rejects %s", (_name, draft, failure) => {
    const score = scoreDraft(draft, expected, catalog)
    expect(score.accepted).toBe(false)
    expect(score.failures).toContain(failure)
  })

  it("reports the accepted share", () => {
    const scores = [
      scoreDraft(good, expected, catalog),
      scoreDraft(null, expected, catalog),
    ]
    expect(acceptedShare(scores)).toBe(0.5)
    expect(acceptedShare([])).toBe(0)
  })
})

describe("reference prompts", () => {
  it("are 50 distinct prompts with known apps and schedules", () => {
    const list = prompts.prompts
    expect(list).toHaveLength(50)
    expect(new Set(list.map((p) => p.id)).size).toBe(50)
    expect(new Set(list.map((p) => p.prompt)).size).toBe(50)
    const known = [
      "github",
      "slack",
      "notion",
      "chat",
      "documents",
      "mail",
    ]
    for (const p of list) {
      expect(p.apps.every((a) => known.includes(a))).toBe(
        true
      )
      expect(
        p.apps.length + p.unsupported.length
      ).toBeGreaterThan(0)
      expect([
        "manual",
        "once",
        "daily",
        "weekly",
        "monthly",
      ]).toContain(p.schedule)
    }
  })
})

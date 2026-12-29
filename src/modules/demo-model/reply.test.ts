import { generateText } from "ai"
import { describe, expect, it } from "vitest"

import {
  clarifyReply,
  modelDraft,
  templates,
} from "@/modules/creation"
import { validateResult } from "@/modules/runs"

import {
  demoModel,
  demoNote,
  demoReply,
  type DemoCall,
} from "."

const format = "Summary: text\nTo reply: list\nTable: table"
const run = (
  asked: string[],
  actions: string[]
): DemoCall => ({
  system: `You are the agent "a".\nWrite your final answer as JSON with one key per section:\n${format}`,
  asked: ["Run now.", ...asked],
  actions,
})

describe("demo replies", () => {
  it("reads the apps on offer and never writes to them", () => {
    expect(
      demoReply(
        run([], ["mail.read_mail", "mail.send_mail"])
      )
    ).toEqual({
      actions: [{ name: "mail.read_mail", arguments: {} }],
    })
  })

  it("lists the documents, then reads each one", () => {
    const actions = [
      "documents.list_documents",
      "documents.read_document",
    ]
    expect(demoReply(run([], actions))).toEqual({
      actions: [{ name: actions[0], arguments: {} }],
    })
    expect(
      demoReply(
        run(
          [`${actions[0]} result: [{"id":"d2"}]`],
          actions
        )
      )
    ).toEqual({
      actions: [
        { name: actions[1], arguments: { id: "d2" } },
      ],
    })
  })

  it("answers in the output format from what was read, and says it is scripted", () => {
    const reply = demoReply(
      run(
        [
          'mail.read_mail result: [{"from":"ana@example.com","subject":"Planning","body":"Thursday?"}]',
        ],
        ["mail.read_mail"]
      )
    ) as { text: string }
    const result = validateResult(format, reply.text)!
    expect(result.sections[0].value).toContain(demoNote)
    expect(result.sections[1].value).toEqual([
      "ana@example.com: Planning: Thursday?",
    ])
  })

  it("asks no question and drafts the ready-made agent for a template's description", async () => {
    const model = demoModel()
    const ask = async (
      instructions: string,
      prompt: string
    ) =>
      JSON.parse(
        (
          await generateText({
            model,
            instructions,
            prompt,
          })
        ).text
      )
    expect(
      clarifyReply.parse(
        await ask(
          "Decide whether the prompt is ambiguous.",
          "x"
        )
      )
    ).toEqual({ ready: true })
    for (const template of templates) {
      const draft = modelDraft.parse(
        await ask(
          "Write an agent draft as JSON",
          template.prompt
        )
      )
      expect(draft.name).toBe(template.reference.name)
    }
  })
})

import { describe, expect, it } from "vitest"

import {
  averageCost,
  priceByModel,
  priceUsage,
} from "./cost"
import agents from "./cost-agents.json"
import rates from "./model-rates.json"

const rate = {
  inputPerMillionUsd: 0.25,
  outputPerMillionUsd: 1.25,
}

describe("priceUsage", () => {
  it("prices tokens at the rates per million", () => {
    expect(
      priceUsage(
        { inputTokens: 1_000_000, outputTokens: 1_000_000 },
        rate
      )
    ).toBeCloseTo(1.5, 10)
    expect(
      priceUsage(
        { inputTokens: 2000, outputTokens: 400 },
        rate
      )
    ).toBeCloseTo(0.001, 10)
    expect(
      priceUsage({ inputTokens: 0, outputTokens: 0 }, rate)
    ).toBe(0)
  })

  it.each([
    { inputTokens: -1, outputTokens: 0 },
    { inputTokens: 0, outputTokens: Number.NaN },
    { inputTokens: Infinity, outputTokens: 0 },
  ])("rejects bad tokens %o", (usage) => {
    expect(() => priceUsage(usage, rate)).toThrow(
      "invalid cost input"
    )
  })

  it("rejects a bad rate", () => {
    const usage = { inputTokens: 1, outputTokens: 1 }
    expect(() =>
      priceUsage(usage, {
        ...rate,
        inputPerMillionUsd: -0.1,
      })
    ).toThrow("invalid cost input")
    expect(() =>
      priceUsage(usage, {
        ...rate,
        outputPerMillionUsd: Number.NaN,
      })
    ).toThrow("invalid cost input")
  })
})

describe("averageCost", () => {
  it("divides all spend by the completed runs, overall and per agent", () => {
    const report = averageCost([
      { agentId: "a", completed: true, usd: 0.002 },
      { agentId: "a", completed: true, usd: 0.004 },
      { agentId: "b", completed: true, usd: 0.006 },
      { agentId: "b", completed: false, usd: 0.002 },
    ])
    expect(report.completed).toBe(3)
    expect(report.totalUsd).toBeCloseTo(0.014, 10)
    expect(report.averageUsd).toBeCloseTo(0.014 / 3, 10)
    expect(report.perAgent.map((p) => p.agentId)).toEqual([
      "a",
      "b",
    ])
    expect(report.perAgent[0].averageUsd).toBeCloseTo(
      0.003,
      10
    )
    expect(report.perAgent[1].averageUsd).toBeCloseTo(
      0.008,
      10
    )
  })

  it("has no average without a completed run", () => {
    expect(() =>
      averageCost([
        { agentId: "a", completed: false, usd: 0.1 },
      ])
    ).toThrow("no completed run")
    expect(() => averageCost([])).toThrow(
      "no completed run"
    )
  })

  it("rejects a negative or non-finite run cost", () => {
    expect(() =>
      averageCost([
        { agentId: "a", completed: true, usd: -1 },
      ])
    ).toThrow("invalid run cost")
  })

  it("a set above the ceiling reports an average above it", () => {
    const report = averageCost([
      { agentId: "a", completed: true, usd: 0.003 },
      { agentId: "a", completed: true, usd: 0.007 },
    ])
    expect(report.averageUsd).toBeGreaterThan(0.004)
  })
})

describe("the fixed agent set", () => {
  it("holds at least five agents covering each step type", () => {
    const steps = new Set(
      agents.agents.flatMap((a) =>
        a.script.map((s) => s.step)
      )
    )
    expect(agents.agents.length).toBeGreaterThanOrEqual(5)
    expect([...steps].sort()).toEqual(
      Object.keys(agents.stepUsage).sort()
    )
  })

  it("ends every script with an answer", () => {
    for (const a of agents.agents) {
      expect(a.script.at(-1)?.step).toBe("answer")
    }
  })

  it("names a rated model for each step type", () => {
    expect(Object.keys(agents.stepModels).sort()).toEqual(
      Object.keys(agents.stepUsage).sort()
    )
    for (const id of Object.values(agents.stepModels)) {
      expect(Object.keys(rates.models)).toContain(id)
    }
  })
})

describe("priceByModel", () => {
  const rated = {
    small: rate,
    large: {
      inputPerMillionUsd: 3,
      outputPerMillionUsd: 15,
    },
  }

  it("prices each model's tokens at its own rate", () => {
    const usd = priceByModel(
      [
        {
          model: "small",
          inputTokens: 2000,
          outputTokens: 400,
        },
        {
          model: "large",
          inputTokens: 1_000_000,
          outputTokens: 0,
        },
      ],
      rated
    )
    expect(usd).toBeCloseTo(0.001 + 3, 10)
  })

  it("does not price a record with no model name or no rate", () => {
    const tokens = { inputTokens: 1, outputTokens: 1 }
    expect(() =>
      priceByModel([{ model: null, ...tokens }], rated)
    ).toThrow("without a model name")
    expect(() =>
      priceByModel([{ model: "other", ...tokens }], rated)
    ).toThrow("no rate for other")
  })
})

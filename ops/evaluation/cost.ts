export type Rate = {
  inputPerMillionUsd: number
  outputPerMillionUsd: number
}

export type Usage = {
  inputTokens: number
  outputTokens: number
}

export type RunCost = {
  agentId: string
  completed: boolean
  usd: number
}

const valid = (n: number) => Number.isFinite(n) && n >= 0

// The price of a usage total: tokens times the model's rates per million
// tokens. A negative or non-finite count or rate is a mistake in the
// input, not a price.
export function priceUsage(usage: Usage, rate: Rate) {
  for (const n of [
    usage.inputTokens,
    usage.outputTokens,
    rate.inputPerMillionUsd,
    rate.outputPerMillionUsd,
  ]) {
    if (!valid(n))
      throw new Error(`invalid cost input: ${n}`)
  }
  return (
    (usage.inputTokens * rate.inputPerMillionUsd +
      usage.outputTokens * rate.outputPerMillionUsd) /
    1_000_000
  )
}

// The price of a run from its usage records grouped by the model each
// names: every group is priced at its own model's rate. A record with no
// model name, or a model with no rate, is not priced.
export function priceByModel(
  usage: (Usage & { model: string | null })[],
  rates: Record<string, Rate>
) {
  return usage.reduce((sum, row) => {
    if (row.model === null)
      throw new Error("usage record without a model name")
    const rate = rates[row.model]
    if (!rate) throw new Error(`no rate for ${row.model}`)
    return sum + priceUsage(row, rate)
  }, 0)
}

export type CostReport = {
  completed: number
  totalUsd: number
  averageUsd: number
  perAgent: {
    agentId: string
    completed: number
    averageUsd: number
  }[]
}

// The average cost per completed run: everything the runs spent, those
// that failed included, divided by the runs that completed. A set with no
// completed run has no average.
export function averageCost(runs: RunCost[]): CostReport {
  for (const r of runs) {
    if (!valid(r.usd))
      throw new Error(`invalid run cost: ${r.usd}`)
  }
  const completed = runs.filter((r) => r.completed).length
  if (completed === 0) throw new Error("no completed run")
  const totalUsd = runs.reduce((sum, r) => sum + r.usd, 0)
  const ids = [...new Set(runs.map((r) => r.agentId))]
  return {
    completed,
    totalUsd,
    averageUsd: totalUsd / completed,
    perAgent: ids.map((agentId) => {
      const own = runs.filter((r) => r.agentId === agentId)
      const done = own.filter((r) => r.completed).length
      if (done === 0) {
        throw new Error(`no completed run for ${agentId}`)
      }
      return {
        agentId,
        completed: done,
        averageUsd:
          own.reduce((s, r) => s + r.usd, 0) / done,
      }
    }),
  }
}

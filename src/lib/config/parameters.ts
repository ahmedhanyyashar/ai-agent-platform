// Behavioral parameters, stated once. Starting values; the
// structure does not change when a value does.
export const parameters = {
  runTimeLimitMinutes: 15,
  // the scheduler decides this many agents of one account in one transaction
  schedulerAgentsPerBatch: 50,
  // the scheduler works this many accounts at once
  schedulerConcurrency: 8,
  // a worker queue client takes up to this many runs at once
  workerRunsPerFetch: 25,
  // seconds between a worker queue client's polls while it is idle
  workerPollSeconds: 0.5,
  missedRunWindowMinutes: 15,
  clarificationQuestionLimit: 5,
  unsavedSessionRetentionDays: 7,
  runHistoryRetentionDays: 90,
  accountDeletionDeadlineDays: 30,
  agentsQuota: 3,
  runsQuotaPerMonth: 100,
  automaticRetriesPerRun: 1,
  // The model of each step type, by model id: an action step is a call in
  // which the model may ask for actions, an answer step writes the result.
  // "default" is the model the deployment configures (MODEL_NAME), so both
  // types use it until another id is set.
  modelByStepType: {
    action: "default",
    answer: "default",
  } as Record<"action" | "answer", string>,
  dashboardStatusWindowDays: 7,
  dashboardLatestResultsShown: 5,
  dashboardUpcomingRunsShown: 5,
  briefingWindowHours: 24,
  expiredDataPurgeDelayHours: 24,
  costCeilingPerCompletedRunUsd: 0.004,
  // The daily run cap derives from the model key's limit; null means
  // no cap until the key is known.
  dailyRunCap: null as number | null,
  supportPauseOpenItems: 20,
  demoAccountLifetimeHours: 24,
  sessionIdleDays: 7,
  sessionAbsoluteDays: 30,
  operatorSessionHours: 8,
  runTokenBudget: 20_000,
  accountDailyTokenBudget: 200_000,
  demoSignInsPerAddressPerHour: 5,
  liveDemoAccountsCap: 200,
  signInRequestsPerWindow: 30,
  signInWindowMinutes: 15,
} as const

export type Parameters = typeof parameters

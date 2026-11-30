// Behavioral parameters P-1 to P-27, stated once. Starting values; the
// structure does not change when a value does.
export const parameters = {
  runTimeLimitMinutes: 15, // P-1
  missedRunWindowMinutes: 15, // P-2
  clarificationQuestionLimit: 5, // P-3
  unsavedSessionRetentionDays: 7, // P-4
  runHistoryRetentionDays: 90, // P-5
  accountDeletionDeadlineDays: 30, // P-6
  agentsQuota: 3, // P-7
  runsQuotaPerMonth: 100, // P-8
  automaticRetriesPerRun: 1, // P-9
  dashboardStatusWindowDays: 7, // P-10
  dashboardLatestResultsShown: 5, // P-11
  dashboardUpcomingRunsShown: 5, // P-12
  briefingWindowHours: 24, // P-13
  expiredDataPurgeDelayHours: 24, // P-14
  costCeilingPerCompletedRunUsd: 0.004, // P-15
  // P-16, the daily run cap, derives from the model key's limit; null means
  // no cap until the key is known.
  dailyRunCap: null as number | null,
  supportPauseOpenItems: 20, // P-17
  demoAccountLifetimeHours: 24, // P-18
  sessionIdleDays: 7, // P-19
  sessionAbsoluteDays: 30, // P-20
  operatorSessionHours: 8, // P-21
  runTokenBudget: 20_000, // P-22
  accountDailyTokenBudget: 200_000, // P-23
  demoSignInsPerAddressPerHour: 5, // P-24
  liveDemoAccountsCap: 200, // P-25
  signInRequestsPerWindow: 30, // P-26
  signInWindowMinutes: 15, // P-27
} as const

export type Parameters = typeof parameters

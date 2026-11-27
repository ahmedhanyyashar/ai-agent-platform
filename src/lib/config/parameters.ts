// Behavioral parameters P-1 to P-15, stated once. Starting values; the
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
  costCeilingPerCompletedRunUsd: 0.1, // P-15
} as const

export type Parameters = typeof parameters

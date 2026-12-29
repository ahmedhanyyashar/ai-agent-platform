import type { LanguageModel } from "ai"

import { parameters } from "@/lib/config"
import type { ReasonCode } from "@/lib/contracts"
import {
  failAbandonedRun,
  finishRun,
  getRunConfiguration,
  getRunForGateway,
  insertResult,
  isDemoAccount,
  startRun,
  withAccount,
  withSystem,
  type Database,
  type RunRow,
} from "@/lib/data-access"
import {
  recordMetric,
  withCorrelation,
  type Logger,
} from "@/lib/telemetry"
import {
  readRunOpening,
  recordReadReply,
} from "@/modules/chat"
import {
  executeRun,
  type GatewayClient,
  type RuntimeResult,
} from "@/modules/runtime"

import { journalFor } from "./events"
import { partialResult, validateResult } from "./results"

// The run of a job, now running; null when it has ended and the job has
// nothing left to do.
export function claimRun(db: Database, runId: string) {
  return withSystem(db, "worker", (scope) =>
    startRun(scope, runId)
  )
}

// A run whose job died for good ends failed with its reason.
export function failDeadRun(
  db: Database,
  runId: string,
  now = new Date()
) {
  return withSystem(db, "worker", (scope) =>
    failAbandonedRun(
      scope,
      runId,
      now,
      parameters.runTimeLimitMinutes * 60
    )
  )
}

// Runs a claimed run to its end and records the outcome. An error it cannot
// record while the run still runs is thrown, so the job is retried. A run still going
// when the time limit passes is failed with timed_out.
// Every log entry of the run carries its id and account.
export function executeClaimedRun(
  db: Database,
  run: RunRow,
  deps: {
    workerId: string
    gateway: GatewayClient
    log: Logger
    model?: LanguageModel
    // the model of an id other than "default"; see the step type models
    modelFor?: (id: string) => LanguageModel | undefined
    stepModels?: Record<"action" | "answer", string>
    // answers the runs of demo accounts in place of the models above
    demoModel?: LanguageModel
    timeLimitMs?: number
    // aborted when the job's lease ends: the attempt then stops and writes
    // nothing, since the retry takes the run over
    signal?: AbortSignal
  }
) {
  const { log } = deps
  return withCorrelation(
    {
      runId: run.id,
      accountId: run.accountId,
      workerId: deps.workerId,
    },
    async () => {
      log.info("run started")
      let timer: NodeJS.Timeout | undefined
      const abort = new AbortController()
      const lease = () => abort.abort()
      deps.signal?.addEventListener("abort", lease)
      if (deps.signal?.aborted) lease()
      try {
        const config = await withSystem(
          db,
          "worker",
          (scope) => getRunConfiguration(scope, run)
        )
        const demo =
          deps.demoModel &&
          (await withAccount(
            db,
            run.accountId,
            isDemoAccount
          ))
            ? deps.demoModel
            : undefined
        const model = demo ?? deps.model
        // A chat read-only run answers into the thread instead
        const reading = run.mode === "read_only"
        const opening = reading
          ? ((await readRunOpening(db, run)) ?? undefined)
          : undefined
        const timedOut = new Promise<RuntimeResult>(
          (resolve) => {
            timer = setTimeout(
              () => {
                abort.abort()
                resolve({
                  ok: false,
                  reason: "timed_out" as ReasonCode,
                })
              },
              deps.timeLimitMs ??
                parameters.runTimeLimitMinutes * 60_000
            )
          }
        )
        const performed: string[] = []
        const running = executeRun(run, {
          performed,
          gateway: deps.gateway,
          log,
          journal: journalFor(db, run),
          config,
          opening,
          model: model ? { db, model } : undefined,
          modelFor: demo ? () => demo : deps.modelFor,
          stepModels: deps.stepModels,
          signal: abort.signal,
        })
        const raced = await Promise.race([
          running,
          timedOut,
        ])
        // a run past its limit was aborted: its runtime stops at the abort
        // and settles before the outcome is written, so no write of the run
        // outlives its job (the job's expiry caps one that never settles)
        await running.catch(() => {})
        // the lease ended: the run belongs to its retry now
        if (deps.signal?.aborted) return null
        if (reading) {
          const finished = await withSystem(
            db,
            "worker",
            (scope) =>
              finishRun(
                scope,
                run.id,
                raced.ok
                  ? { status: "completed" }
                  : {
                      status: "failed",
                      reason: raced.reason,
                    }
              )
          )
          if (finished) {
            await recordReadReply(
              db,
              run,
              raced.ok
                ? { ok: true, text: raced.output ?? "" }
                : { ok: false, reason: raced.reason }
            )
          }
          log.info("read run finished", {
            status: finished?.status,
          })
          return finished
        }
        // A configured agent completes only with a result
        // that holds every section of its output format
        const stored =
          raced.ok && config
            ? validateResult(
                config.outputFormat,
                raced.output ?? ""
              )
            : null
        const result: RuntimeResult =
          raced.ok && config && !stored
            ? { ok: false, reason: "invalid_result" }
            : raced
        const finished = await withSystem(
          db,
          "worker",
          async (scope) => {
            const row = await finishRun(
              scope,
              run.id,
              result.ok
                ? { status: "completed" }
                : {
                    status: "failed",
                    reason: result.reason,
                  }
            )
            // a failed run keeps what its succeeded steps produced
            const kept =
              row?.status === "completed"
                ? stored
                : row?.status === "failed"
                  ? partialResult(performed)
                  : null
            if (kept) {
              await insertResult(scope, {
                runId: run.id,
                accountId: run.accountId,
                result: kept,
              })
            }
            return row
          }
        )
        log.info("run finished", {
          status: finished?.status,
          reason: finished?.failureReason,
          explanation: finished?.failureExplanation,
        })
        recordMetric("runs.finished", 1, {
          status: finished?.status ?? "unchanged",
          reason: finished?.failureReason ?? "none",
        })
        return finished
      } catch (error) {
        // a run that was deleted with its agent or cancelled while it ran
        // has ended: that is an outcome, not a failure
        const current = await withSystem(
          db,
          "worker",
          (scope) => getRunForGateway(scope, run.id)
        ).catch(() => null)
        if (current?.status === "running") throw error
        log.info("run ended while it was running")
        return null
      } finally {
        deps.signal?.removeEventListener("abort", lease)
        clearTimeout(timer)
        abort.abort()
      }
    }
  )
}

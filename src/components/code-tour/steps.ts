export type CodeStep = {
  title: string
  body: string
  file: string
  // text on the first and on the last line shown
  from: string
  to: string
}

// One run, from the button to the result on screen.
export const runSteps: CodeStep[] = [
  {
    title: "The button asks for a run",
    body: "Run now sends the agent id to the API and opens the run page with the id it gets back. A refusal shows the server's own message.",
    file: "src/components/run-starter.tsx",
    from: 'const response = await fetch("/api/v1/runs"',
    to: "router.push(`/runs/${body.id}`)",
  },
  {
    title: "The API checks who is asking",
    body: "The route does no business work. It finds the signed-in account, validates the body and hands over to the runs module.",
    file: "src/app/api/v1/runs/route.ts",
    from: "export const POST = withRequestContext",
    to: "const { db, accountId } = context",
  },
  {
    title: "Guards decide whether it may run",
    body: "Each reason to refuse is checked in one place, so the button, the scheduler and the chat agree. The first that holds is the answer.",
    file: "src/modules/runs/guards.ts",
    from: "await (async (): Promise<Condition | null> => {",
    to: "if (await hasOpenRun(scope, agent.id))",
  },
  {
    title: "The run and its job are saved together",
    body: "The run row and the queued job share one transaction: there is never a run without a job, or a job without a run. The permissions are copied onto the run here.",
    file: "src/modules/runs/queue.ts",
    from: "const run = await scope.tx.transaction",
    to: "return { ok: true, run, repeated: false }",
  },
  {
    title: "A worker takes the job",
    body: "A separate process claims the run. A run that already ended is not claimed again, so a retried job cannot repeat it.",
    file: "src/worker/run-jobs.ts",
    from: "jobs.map(async (job) => {",
    to: "job.expireInSeconds * 1000",
  },
  {
    title: "The model chooses the next action",
    body: "The step loop sends the conversation and the allowed actions to the model. When it asks for no more actions, its text is the answer.",
    file: "src/modules/runtime/loop.ts",
    from: "const asking = modelOf(",
    to: "return { ok: true, output: reply.text }",
  },
  {
    title: "The gateway can refuse",
    body: "Every action goes through a separate service. Whatever the model asked for, an action outside the run's permissions or mode is journaled as refused.",
    file: "src/gateway/perform.ts",
    from: "const adapter = adapters.find(",
    to: 'return refused("action not permitted for this run")',
  },
  {
    title: "Only the gateway holds the credential",
    body: "The gateway reads the app credential, performs the action and removes any echo of the credential from the answer.",
    file: "src/gateway/perform.ts",
    from: "const credential = await credentialFor(",
    to: "fetch: deps.fetch ?? fetch,",
  },
  {
    title: "The outcome is written once",
    body: "A completed run keeps its checked result. A failed one keeps what its successful steps produced.",
    file: "src/modules/runs/execute.ts",
    from: "// a failed run keeps what its succeeded steps produced",
    to: "return row",
  },
  {
    title: "The page follows along",
    body: "The run page holds a stream open. The server reads from the store, so a browser that reconnects carries on from the last event it saw.",
    file: "src/server/streams.ts",
    from: "for (const event of events) {",
    to: "lastStatus = run.status",
  },
]

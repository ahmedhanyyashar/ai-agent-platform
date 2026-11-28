import { RunView } from "@/components/run-view"

export default async function RunPage({
  params,
}: PageProps<"/runs/[runId]">) {
  const { runId } = await params
  return (
    <main className="flex flex-col gap-6">
      <h1>Run</h1>
      <RunView runId={runId} />
    </main>
  )
}

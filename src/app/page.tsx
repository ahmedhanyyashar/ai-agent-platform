import { RunStarter } from "@/components/run-starter"
import { skeletonAgentId } from "@/server/context"

export default function HomePage() {
  return (
    <main>
      <h1>Ai Agent Platform</h1>
      <RunStarter agentId={skeletonAgentId} />
    </main>
  )
}

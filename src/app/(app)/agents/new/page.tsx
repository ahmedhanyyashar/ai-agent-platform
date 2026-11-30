import { ChevronLeft } from "lucide-react"
import Link from "next/link"

import { CreateAgent } from "@/components/create-agent"

// ED-3: creation is its own page inside the app shell, one narrow column
// with the way back to the agents list.
export default function NewAgentPage() {
  return (
    <main className="mx-auto flex w-full max-w-160 flex-col gap-3">
      <Link
        href="/agents"
        className="flex items-center gap-1 text-xs text-muted-foreground"
      >
        <ChevronLeft
          aria-hidden="true"
          className="size-3"
        />
        Agents
      </Link>
      <CreateAgent />
    </main>
  )
}

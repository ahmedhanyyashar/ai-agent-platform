import type { TourStep } from "@/lib/tour"

async function read<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url)
    return response.ok
      ? ((await response.json()) as T)
      : null
  } catch {
    return null
  }
}

// The app's tour. The steps about an agent and a run use the account's own,
// and are left out while it has none.
export async function appTourSteps(): Promise<TourStep[]> {
  const [agents, runs] = await Promise.all([
    read<{ id: string }[]>("/api/v1/agents"),
    read<{ entries: { id: string }[] }>(
      "/api/v1/runs?status=completed"
    ),
  ])
  const agent = agents?.[0]
  const run = runs?.entries[0]
  const steps: (TourStep | false)[] = [
    !!agent && {
      path: "/",
      target: '[data-tour="results"]',
      title: "Your results",
      body: "What your agents produced lands here, next to anything that needs you.",
    },
    {
      path: "/agents/new",
      target: '[data-tour="describe"]',
      title: "Describe a chore",
      body: "Say what you want in plain words, or start from a template. You review the agent before it is saved.",
    },
    !!agent && {
      path: `/agents/${agent.id}`,
      target: '[data-tour="run-now"]',
      title: "Run it",
      body: "Run an agent by hand, or give it a schedule in its setup.",
    },
    !!run && {
      path: `/runs/${run.id}`,
      target: '[data-tour="run-events"]',
      title: "See what it did",
      body: "Every step of a run is listed here as it happens, with its result above.",
    },
    {
      path: "/apps",
      target: '[data-tour="apps"]',
      title: "Connect apps",
      body: "An agent acts only within the permissions saved with it. Replay this tour from the account menu.",
    },
  ]
  return steps.filter((step) => step !== false)
}

"use client"

import { Ellipsis } from "lucide-react"
import type { Route } from "next"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// The menu of an agent on the list: Edit setup, Pause or Resume,
// Ask about its work, then Delete agent last, after a confirmation.
export function AgentCardMenu({
  agentId,
  name,
  paused,
}: {
  agentId: string
  name: string
  paused: boolean
}) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)

  async function send(path: string, method: string) {
    const response = await fetch(
      `/api/v1/agents/${agentId}${path}`,
      { method }
    )
    return response.ok
  }

  async function remove() {
    if (await send("", "DELETE")) {
      toast.success("Agent deleted")
      router.refresh()
    } else {
      toast.error("That did not work. Try again.")
    }
  }

  async function toggle() {
    if (await send(paused ? "/resume" : "/pause", "POST")) {
      toast.success(
        paused ? "Agent resumed" : "Agent paused"
      )
      router.refresh()
    } else {
      toast.error("That did not work. Try again.")
    }
  }

  return (
    <>
      {/* not modal: a modal menu hides the page while its links stay focusable */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Menu for ${name}`}
          >
            <Ellipsis aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link
              href={`/agents/${agentId}?tab=setup` as Route}
            >
              Edit setup
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void toggle()}>
            {paused ? "Resume" : "Pause"}
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link
              href={`/agents/${agentId}?tab=chat` as Route}
            >
              Ask about its work
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setConfirming(true)}
          >
            Delete agent
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog
        open={confirming}
        onOpenChange={setConfirming}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Deleting this agent removes its schedule,
              runs, results and chat. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              Keep agent
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void remove()}
            >
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

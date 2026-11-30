import { Bot } from "lucide-react"

import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar"

// DS-21: the agent's mark, an icon on a soft ground, 24, 32 or 40 px.
export function AgentMark({
  size = "default",
}: {
  size?: "sm" | "default" | "lg"
}) {
  return (
    <Avatar size={size}>
      <AvatarFallback className="rounded-lg bg-accent text-link">
        <Bot aria-hidden="true" className="size-4" />
      </AvatarFallback>
    </Avatar>
  )
}

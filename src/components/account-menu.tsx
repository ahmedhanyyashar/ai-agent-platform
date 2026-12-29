"use client"

import { UserRound } from "lucide-react"
import type { Route } from "next"
import { useTheme } from "next-themes"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { useStartTour } from "@/components/tour/tour-provider"
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// The account menu. The theme choice (light, dark or the system
// setting) is kept between visits and applied before the first paint by the
// theme provider.
export function AccountMenu({
  plan,
  compact = false,
}: {
  plan: string
  compact?: boolean
}) {
  const router = useRouter()
  const startTour = useStartTour()
  const { theme, setTheme } = useTheme()
  return (
    // not modal: a modal menu hides the page while its links stay focusable
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title="Account"
          aria-label={compact ? "Account" : undefined}
          className="flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-card group-data-[collapsible=icon]:justify-center"
        >
          <Avatar>
            <AvatarFallback className="bg-accent text-link">
              <UserRound
                aria-hidden="true"
                className="size-4"
              />
            </AvatarFallback>
          </Avatar>
          {compact ? null : (
            <span className="flex flex-col group-data-[collapsible=icon]:hidden">
              <span className="font-medium">Account</span>
              <span className="text-xs text-muted-foreground">
                {plan}
              </span>
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top">
        <DropdownMenuItem asChild>
          <Link href="/account">Account</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/privacy">Privacy and terms</Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={startTour}>
          Take the tour
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={"/guide" as Route}>Help</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={theme ?? "system"}
          onValueChange={setTheme}
        >
          <DropdownMenuRadioItem value="light">
            Light
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            Dark
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            System
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            void fetch("/api/v1/auth/sign-out", {
              method: "POST",
            }).then(() => router.push("/sign-in"))
          }}
        >
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

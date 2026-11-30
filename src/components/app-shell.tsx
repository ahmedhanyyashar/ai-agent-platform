"use client"

import { cn } from "cn"
import {
  Bell,
  Bot,
  House,
  Plus,
  Sparkles,
  X,
  Zap,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSyncExternalStore } from "react"

import { AccountMenu } from "@/components/account-menu"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar"

const nav = [
  { href: "/", label: "Home", icon: House },
  { href: "/agents", label: "Agents", icon: Bot },
  { href: "/runs", label: "Runs", icon: Zap },
  { href: "/apps", label: "Apps", icon: Sparkles },
] as const

function subscribe(onChange: () => void) {
  const query = window.matchMedia("(min-width: 1024px)")
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

// DS-19: the sidebar from 1024 px, the icon rail from 640 px, the bars below.
function useWide() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => true
  )
}

function current(pathname: string, href: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`)
}

function Wordmark() {
  return (
    <span className="flex items-center gap-2 font-semibold">
      <span className="grid size-5.5 place-items-center rounded-md bg-primary text-primary-foreground">
        <Sparkles aria-hidden="true" className="size-3.5" />
      </span>
      <span className="group-data-[collapsible=icon]:hidden">
        Agent Platform
      </span>
    </span>
  )
}

function NotificationsBell({
  unviewed,
}: {
  unviewed: number
}) {
  return (
    <Button asChild variant="ghost" size="icon">
      <Link
        href="/notifications"
        title="Notifications"
        aria-label={`Notifications, ${unviewed} new`}
        className="relative"
      >
        <Bell aria-hidden="true" />
        {unviewed > 0 && (
          <Badge className="absolute -top-0.5 -right-1 h-4 min-w-4 px-1">
            {unviewed}
          </Badge>
        )}
      </Link>
    </Button>
  )
}

export function AppShell({
  unviewed,
  usage,
  plan,
  children,
}: {
  unviewed: number
  usage: { used: number; quota: number }
  plan: string
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const wide = useWide()
  const ratio = usage.used / usage.quota
  // the creation flow is a focused page: a top bar with a close control and
  // one narrow column, no navigation
  if (pathname.startsWith("/agents/new"))
    return (
      <div className="flex min-h-svh flex-col">
        <header className="flex h-14 items-center justify-between border-b px-4">
          <span className="font-semibold">
            Create agent
          </span>
          <Button asChild variant="ghost" size="icon">
            <Link
              href="/agents"
              title="Close"
              aria-label="Close"
            >
              <X aria-hidden="true" />
            </Link>
          </Button>
        </header>
        <div className="mx-auto w-full max-w-160 p-4 sm:py-8">
          {children}
        </div>
      </div>
    )
  return (
    <SidebarProvider
      open={wide}
      onOpenChange={() => {}}
      className="flex-col sm:flex-row"
      style={
        {
          "--sidebar-width": "14.5rem",
          "--sidebar-width-icon": "4rem",
        } as React.CSSProperties
      }
    >
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b bg-card px-4 sm:hidden">
        <Wordmark />
        <span className="flex items-center gap-1">
          <NotificationsBell unviewed={unviewed} />
          <AccountMenu plan={plan} compact />
        </span>
      </header>
      <Sidebar collapsible="icon" aria-label="Main">
        <SidebarHeader className="gap-4 p-3 group-data-[collapsible=icon]:items-center">
          <div className="flex h-8 items-center justify-between px-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
            <Wordmark />
            <span className="group-data-[collapsible=icon]:hidden">
              <NotificationsBell unviewed={unviewed} />
            </span>
          </div>
          <div className="grid">
            <Button
              asChild
              variant="outline"
              title="Create agent"
            >
              <Link href="/agents/new">
                <Plus aria-hidden="true" />
                <span className="group-data-[collapsible=icon]:sr-only">
                  Create agent
                </span>
              </Link>
            </Button>
          </div>
        </SidebarHeader>
        <SidebarContent className="p-3 pt-0">
          <nav aria-label="Primary">
            <SidebarMenu className="gap-0.5">
              {nav.map(({ href, label, icon: Icon }) => {
                const active = current(pathname, href)
                return (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={label}
                    >
                      <Link
                        href={href}
                        aria-current={
                          active ? "page" : undefined
                        }
                      >
                        <Icon aria-hidden="true" />
                        <span>{label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </nav>
        </SidebarContent>
        <SidebarFooter className="gap-3 p-3">
          <div className="flex flex-col gap-1.5 px-2 text-xs group-data-[collapsible=icon]:hidden">
            <span className="text-muted-foreground">
              {usage.used} of {usage.quota} runs this month
            </span>
            <Progress
              value={Math.min(100, ratio * 100)}
              variant={
                ratio >= 1
                  ? "at-limit"
                  : ratio >= 0.8
                    ? "near-limit"
                    : "default"
              }
              aria-label="Runs this month"
            />
          </div>
          <AccountMenu plan={plan} />
        </SidebarFooter>
      </Sidebar>
      <div className="min-w-0 flex-1 pb-16 sm:pb-0">
        <div className="mx-auto flex max-w-(--content-max) flex-col gap-6 p-4 sm:p-6 lg:p-8">
          {children}
          <footer>
            <Link href="/privacy">Privacy and terms</Link>
          </footer>
        </div>
      </div>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 grid h-16 grid-cols-5 border-t bg-card sm:hidden"
      >
        {[nav[0], nav[1], null, nav[2], nav[3]].map(
          (item) => {
            if (!item)
              return (
                <Link
                  key="create"
                  href="/agents/new"
                  className="flex flex-col items-center justify-center gap-0.5 text-xs text-muted-foreground"
                >
                  <span className="grid h-8 w-10 place-items-center rounded-lg bg-accent text-link">
                    <Plus
                      aria-hidden="true"
                      className="size-4"
                    />
                  </span>
                  Create
                </Link>
              )
            const active = current(pathname, item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 text-xs",
                  active
                    ? "text-link"
                    : "text-muted-foreground"
                )}
              >
                <item.icon
                  aria-hidden="true"
                  className="size-4"
                />
                {item.label}
              </Link>
            )
          }
        )}
      </nav>
    </SidebarProvider>
  )
}

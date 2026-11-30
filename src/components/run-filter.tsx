"use client"

import type { Route } from "next"
import { useRouter } from "next/navigation"

import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"

// DS-28: the status filter of the runs list as a segmented control; the
// choice is the page's address, so it survives a reload and can be shared.
export function RunFilter({
  options,
  value,
}: {
  options: { value: string; label: string; href: string }[]
  value: string
}) {
  const router = useRouter()
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      aria-label="Filter by status"
      value={value}
      onValueChange={(next) => {
        const option = options.find((o) => o.value === next)
        if (option) router.push(option.href as Route)
      }}
    >
      {options.map((o) => (
        <ToggleGroupItem key={o.value} value={o.value}>
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

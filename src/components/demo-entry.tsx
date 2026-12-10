"use client"

import { Button } from "@/components/ui/button"
import { track } from "@/lib/analytics"

// The sign-in page's demo form: it posts to the demo route and counts the
// click.
export function DemoEntry() {
  return (
    <form
      action="/api/v1/auth/demo"
      method="post"
      className="grid"
      onSubmit={() => track("demo_entry_click")}
    >
      <Button type="submit" size="lg">
        Try the demo
      </Button>
    </form>
  )
}

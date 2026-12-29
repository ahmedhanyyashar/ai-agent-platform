import { Button } from "@/components/ui/button"

// The operator sign-in of a local demo run.
export function DemoOperatorEntry() {
  return (
    <form
      action="/api/v1/auth/demo/operator"
      method="post"
      className="grid"
    >
      <Button type="submit" size="lg" variant="outline">
        Open the operator console
      </Button>
    </form>
  )
}

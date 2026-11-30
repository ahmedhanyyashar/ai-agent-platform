"use client"

import { Button } from "@/components/ui/button"

// Sends the browser's timezone with the sign-in so the account starts with
// it (FR-2).
export function ProviderButtons({
  providers,
  operator = false,
}: {
  providers: { id: string; name: string }[]
  operator?: boolean
}) {
  return (
    <div className="grid gap-3">
      {providers.map((provider) => (
        <Button
          key={provider.id}
          type="button"
          variant={operator ? "default" : "outline"}
          size="lg"
          onClick={() => {
            const tz =
              Intl.DateTimeFormat().resolvedOptions()
                .timeZone
            // a full navigation to a route handler that redirects away
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.href = `/api/v1/auth/start?provider=${encodeURIComponent(provider.id)}&tz=${encodeURIComponent(tz)}${operator ? "&scope=operator" : ""}`
          }}
        >
          Continue with {provider.name}
        </Button>
      ))}
    </div>
  )
}

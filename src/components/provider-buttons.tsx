"use client"

// Sends the browser's timezone with the sign-in so the account starts with
// it (FR-2).
export function ProviderButtons({
  providers,
}: {
  providers: { id: string; name: string }[]
}) {
  return (
    <>
      {providers.map((provider) => (
        <button
          key={provider.id}
          type="button"
          onClick={() => {
            const tz =
              Intl.DateTimeFormat().resolvedOptions()
                .timeZone
            // a full navigation to a route handler that redirects away
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.href = `/api/v1/auth/start?provider=${encodeURIComponent(provider.id)}&tz=${encodeURIComponent(tz)}`
          }}
        >
          Continue with {provider.name}
        </button>
      ))}
    </>
  )
}

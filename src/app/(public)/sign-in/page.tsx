import { ProviderButtons } from "@/components/provider-buttons"
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { loadConfig } from "@/lib/config"
import {
  demoRefusals,
  sessionEndedMessage,
  signInMessages,
  signUpsPaused,
  type SignInReason,
} from "@/modules/account"
import { getDatabase } from "@/server/context"

export default async function SignInPage({
  searchParams,
}: PageProps<"/sign-in">) {
  const { reason } = await searchParams
  const ended = reason === "session_ended"
  const message =
    typeof reason === "string"
      ? (signInMessages[reason as SignInReason] ??
        demoRefusals[reason as keyof typeof demoRefusals] ??
        null)
      : null
  // Sign-ups are paused while support has too many open items
  const paused = await signUpsPaused(getDatabase())
  const providers = loadConfig(
    "web"
  ).env.AUTH_PROVIDERS.map(({ id, name }) => ({ id, name }))
  return (
    <main className="flex max-w-110 flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-title">
          Describe a chore. An agent does it.
        </h1>
        <p className="text-base text-muted-foreground">
          Agents read your mail, documents and chat on a
          schedule and bring back what matters, with every
          step shown.
        </p>
      </div>
      {paused ? (
        <Alert variant="warning">
          <AlertDescription>
            {demoRefusals.signups_paused}
          </AlertDescription>
        </Alert>
      ) : null}
      {ended ? (
        <Alert variant="warning">
          <AlertDescription>
            {sessionEndedMessage}
          </AlertDescription>
        </Alert>
      ) : null}
      {message ? (
        <Alert variant="destructive">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-col gap-3">
        {paused ? null : (
          <>
            <form
              action="/api/v1/auth/demo"
              method="post"
              className="grid"
            >
              <Button type="submit" size="lg">
                Try the demo
              </Button>
            </form>
            <p className="text-center text-xs text-muted-foreground">
              Sample mail, documents and chat. Deleted after
              24 hours.
            </p>
            {providers.length > 0 ? (
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <Separator className="flex-1" />
                or
                <Separator className="flex-1" />
              </div>
            ) : null}
          </>
        )}
        <ProviderButtons providers={providers} />
      </div>
    </main>
  )
}

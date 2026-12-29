import { DemoOperatorEntry } from "@/components/demo-operator-entry"
import { ProviderButtons } from "@/components/provider-buttons"
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { loadConfig } from "@/lib/config"
import { demoOperatorEnabled } from "@/server/demo-operator"

const messages: Record<string, string> = {
  failed: "Sign-in did not complete. You can try again.",
  not_allowed: "This identity is not an operator.",
}

// Operators sign in through the same providers; only listed
// identities get a session.
export default async function OperatorSignInPage({
  searchParams,
}: PageProps<"/operator/sign-in">) {
  const { reason } = await searchParams
  const message =
    typeof reason === "string" ? messages[reason] : null
  const providers = loadConfig(
    "web"
  ).env.AUTH_PROVIDERS.map(({ id, name }) => ({ id, name }))
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1>Operator console</h1>
      <ProviderButtons providers={providers} operator />
      {demoOperatorEnabled() ? <DemoOperatorEntry /> : null}
      {message ? (
        <Alert variant="destructive">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}
    </main>
  )
}

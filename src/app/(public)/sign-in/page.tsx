import { ProviderButtons } from "@/components/provider-buttons"
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { loadConfig } from "@/lib/config"
import {
  signInMessages,
  type SignInReason,
} from "@/modules/account"

export default async function SignInPage({
  searchParams,
}: PageProps<"/sign-in">) {
  const { reason } = await searchParams
  const message =
    typeof reason === "string" && reason in signInMessages
      ? signInMessages[reason as SignInReason]
      : null
  const providers = loadConfig(
    "web"
  ).env.AUTH_PROVIDERS.map(({ id, name }) => ({ id, name }))
  return (
    <main className="flex flex-col gap-4">
      <h1>Agent Platform</h1>
      <p>Describe a chore. An agent does it.</p>
      <ProviderButtons providers={providers} />
      {message ? (
        <Alert variant="destructive">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}
    </main>
  )
}

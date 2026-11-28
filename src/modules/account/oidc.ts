import * as client from "openid-client"

import type { IdentityProvider } from "./sign-in"

export type OidcSettings = {
  id: string
  name: string
  issuer: string
  clientId: string
  clientSecret: string
}

// An OpenID Connect provider using the authorization code flow with a proof
// key; state and nonce are checked on the callback (TH-1).
export function oidcProvider(
  settings: OidcSettings
): IdentityProvider {
  let discovered: Promise<client.Configuration> | undefined
  const configuration = () =>
    (discovered ??= client
      .discovery(
        new URL(settings.issuer),
        settings.clientId,
        settings.clientSecret
      )
      .catch((error) => {
        discovered = undefined
        throw error
      }))
  return {
    id: settings.id,
    name: settings.name,
    async authorizationUrl(redirectUri, checks) {
      return client.buildAuthorizationUrl(
        await configuration(),
        {
          redirect_uri: redirectUri,
          scope: "openid email",
          state: checks.state,
          nonce: checks.nonce,
          code_challenge:
            await client.calculatePKCECodeChallenge(
              checks.verifier
            ),
          code_challenge_method: "S256",
        }
      )
    },
    async complete(callbackUrl, checks) {
      const tokens = await client.authorizationCodeGrant(
        await configuration(),
        callbackUrl,
        {
          pkceCodeVerifier: checks.verifier,
          expectedState: checks.state,
          expectedNonce: checks.nonce,
        }
      )
      const claims = tokens.claims()
      if (!claims) throw new Error("no identity token")
      return {
        subject: claims.sub,
        email:
          typeof claims.email === "string"
            ? claims.email
            : null,
        emailVerified: claims.email_verified === true,
      }
    },
  }
}

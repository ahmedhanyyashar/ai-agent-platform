# Sign-in with an identity provider (IF-1)

- Authorization code flow with a proof key, following current security guidance; state and nonce are verified on every callback (TH-1).
- The platform reads identity attributes and stores no password (A-17).
- If authentication fails or is cancelled, the user sees the reason (FR-5). If the provider is unavailable, sign-in says so and existing sessions are unaffected.
- Adding a provider is configuration, not code.

Reviewed against: 7c46060

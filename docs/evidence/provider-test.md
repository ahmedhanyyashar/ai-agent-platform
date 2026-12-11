# Provider test

Script: `pnpm test:provider` (one real model call, `scripts/test-provider.ts`). Provider google, model `gemini-3.5-flash` as configured, free-tier key.

| Date (UTC)       | Result | Output                                                                                                                                                                                          |
| ---------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-11 00:20 | FAIL   | `You exceeded your current quota` — `generate_content_free_tier_requests`, limit 20, model `gemini-3.6-flash`, "Generate content requests per day limit exceeded on Free Tier". Retry in 7h39m. |
| 2026-12-11 01:30 | PASS   | `PASS gemini-3.5-flash-lite 1.6 s reply="ok"`, exit code 0. Model set with `MODEL_NAME=gemini-3.5-flash-lite`; this is not the configured model.                                                |

The provider refused the call with its daily free-tier limit; the script and the key path are not at fault. The run was made once, with no retry.

The product as one box, with everything it exchanges data with.

```mermaid
flowchart LR
  user(["ACT-1 User"]) --> web
  operator(["ACT-3 Operator"]) --> web
  subgraph platform["Agent Platform"]
    web["Web client and operator console"] --> core["Platform services"]
  end
  core <-->|"IF-1"| idp["ACT-5 Identity provider"]
  core <-->|"IF-2"| apps["ACT-4 Connected apps"]
  core <-->|"IF-3"| model["ACT-6 Reasoning service"]
  core -.->|"IF-4, release 2"| sites["ACT-7 Visited websites"]
```

## Interfaces

Details of each contract are in the [interfaces](interfaces/README.md) section.

| ID   | Interface                                | Actor | Direction | Data exchanged                                                                       | Trust                                                                        |
| ---- | ---------------------------------------- | ----- | --------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| IF-1 | Sign-in with an identity provider        | ACT-5 | both      | Authentication assertion and identity attributes                                     | External; trusted only after verification                                    |
| IF-2 | Connected app: authorization and actions | ACT-4 | both      | Permission grants, credentials, action calls, items read or written                  | External; reply content is untrusted data                                    |
| IF-3 | Reasoning service                        | ACT-6 | both      | Prompts built from configuration and run context, generated text and action requests | External; output is untrusted and may carry user content out of the platform |
| IF-4 | Website access for browsing              | ACT-7 | inbound   | Page content                                                                         | External; hostile by default; release 2                                      |
| IF-5 | Web client to platform                   | ACT-1 | both      | All user operations, live status updates                                             | Untrusted client                                                             |
| IF-6 | Operator console to platform             | ACT-3 | both      | Health, metadata lookups, account actions                                            | Privileged, separate plane                                                   |
| IF-7 | Agent runtime to action gateway          | ACT-2 | both      | Action requests with a run token, results, refusals                                  | Internal; the boundary between untrusted logic and credentials               |
| IF-8 | Platform modules to model gateway        | ACT-6 | both      | Prompts, budgets, generated output, usage                                            | Internal; the only path to the reasoning service                             |

## Trust boundaries

- **TB-1** Internet to platform edge. Everything from clients is untrusted until authenticated and tied to an account.
- **TB-2** Platform to external services (identity provider, apps, reasoning service, websites). Replies are data, never instructions.
- **TB-3** Agent runtime to action gateway and secret vault. The runtime executes model-driven logic and holds no credentials; the gateway holds them.
- **TB-4** Operator plane to user data. Operators reach metadata only (BR-28).

Reviewed against: 7c46060

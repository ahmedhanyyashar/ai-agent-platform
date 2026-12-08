# Security policy

## Reporting a vulnerability

Do not open a public issue for a security problem. Report it privately through the repository's private vulnerability reporting (the Security tab, "Report a vulnerability"). Include what you found, the steps to reproduce it and the version or commit you tested.

You can expect an acknowledgement within a few days and a fix or a written assessment after that. Please give us time to fix the problem before you disclose it.

## Scope

In scope: the web application, the run worker, the action gateway and the database migrations in this repository. Reports about tenant isolation (one account reading another's data), credential exposure, permission checks in the gateway and session handling are the most valuable.

Out of scope: findings that need a modified build or a stolen operator identity, and the sample apps, which hold seeded data only.

## How the platform limits risk

- Agents hold no credentials. Only the action gateway reads app credentials, and it performs an action only when the run token and the permissions saved with the agent allow it.
- Credentials are stored sealed with envelope encryption, and the gateway removes an echoed credential from every answer.
- Every account's data is isolated by row-level policies in the database as well as in the code.
- Sessions are kept on the server and can be revoked.

## Supported versions

Only the latest commit on the default branch receives fixes.

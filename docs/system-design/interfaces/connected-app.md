# Connected app (IF-2)

One adapter per app, loaded only inside the action gateway and the connection module. An adapter declares:

- the catalog of actions, each marked read or write and with the permission it needs (FR-25, BR-26);
- the authorization flow and token refresh;
- whether each write supports an idempotency key (AD-7);
- how app failures map to reason codes and to transient or permanent;
- rate-limit handling that honors the app's retry hints.

The sample apps are adapters of the same contract over seeded data; they make no network call and need no credential (D-33).

Credentials go from the authorization callback straight into the vault. A revoked or expired grant sets the connection status, marks dependent agents and creates a notification (FR-28, BR-12). The connector test kit runs the same checks for every adapter (NFR-14).

Reviewed against: 7c46060

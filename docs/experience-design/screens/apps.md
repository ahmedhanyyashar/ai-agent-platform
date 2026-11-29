# Apps (SRF-10)

```
+--------------------------------------------------+
| Apps                                             |
| Mail      *Connected*       [Disconnect Mail]    |
| Chat      *Expired*         [Reconnect Chat]     |
| Calendar  *Not connected*   [Connect Calendar]   |
+--------------------------------------------------+
```

- Content: every catalog app with its status, its actions and the agents that use it (FR-25) (UX-17).
- Actions: one primary action per app (PAT-12). Disconnect confirms (PAT-6).
- States: loading; error with retry; returning from authorization shows a banner.
- Data: catalog and connections.
- Narrow: one app per card. Elements: DS-9, DS-8, DS-5.

Reviewed against: 7c46060

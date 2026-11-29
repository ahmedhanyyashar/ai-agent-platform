# Dashboard (SRF-2)

```
+----------------------------------------------------------+
| Dashboard                       [Create agent]   <Notes 2> |
+----------------------------------------------------------+
| Needs attention                                          |
|  *Failed*  Inbox summary    Access to Mail stopped       |
|            [Reconnect Mail]                              |
|  *Needs connection*  Weekly report   [Connect Chat]      |
+----------------------------------------------------------+
| Counts for the period: Completed 12 | Failed 1 | Running 0 | Skipped 2 |
| Agents with a schedule: 4                                |
+----------------------------------------------------------+
| Briefing                                                 |
|  Generated from your recent runs ...                     |
+----------------------------------------------------------+
| Latest results            | Upcoming runs                |
|  Inbox summary, today     |  Weekly report, Mon 09:00    |
+----------------------------------------------------------+
```

- Content, in this order (PAT-8): needing attention, counts and number of active agents with a schedule, briefing, latest results, upcoming runs (UX-10). Every item links to its agent or run.
- Actions: Create agent, open an item, open notifications (PAT-14).
- States: loading uses placeholders (DS-18); empty is the first-run state with the create action (FR-65); error shows a retry; partial shows an error only in the failed section (PAT-7).
- Data: dashboard summary, notifications, live account updates.
- Narrow: one column in the same order; counts wrap onto two lines. Elements: DS-8, DS-9, DS-16, DS-17.

Reviewed against: 7c46060

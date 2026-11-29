# Run detail (SRF-9)

```
+--------------------------------------------------+
| Inbox summary  run of Mon 09:00   *Failed*       |
| Started by: schedule   Configuration version 3   |
+--------------------------------------------------+
| What happened                                    |
|  Access to Mail stopped working during this run. |
|  [Reconnect Mail]   <Run again>                  |
+--------------------------------------------------+
| Result (sections in output format order)         |
|  Summary: ...                                    |
|  Items: <list>      Output references: <links>   |
+--------------------------------------------------+
| Events ~ live ~            [Stop auto-scroll]    |
|  09:00:02 Read mail ... ok                       |
|  09:00:09 Post to chat ... refused               |
+--------------------------------------------------+
```

- Content: header, failure panel when failed (PAT-5), result as typed sections, a links section to the items used (FR-101), the actions taken with links (FR-102) and output references (FR-53, FR-55, FR-56), events live, visited addresses for browsing runs (FR-78) (UX-7).
- Actions: the failure panel's primary action, run again, stop auto-scroll, cancel while queued or running.
- States: queued and running show the timeline growing; stream interrupted uses PAT-15; result absent for failed runs; long sections are collapsed with an expand control (CR-18).
- Data: run, events after a cursor with live stream, result.
- Narrow: panel first, then result, then events; event rows wrap. Elements: DS-15, DS-20, DS-8, DS-12.

Reviewed against: 7c46060

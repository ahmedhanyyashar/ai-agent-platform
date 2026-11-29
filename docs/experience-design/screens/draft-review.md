# Draft review (SRF-4)

```
+-------------------------------------------------+
| Review your agent             [Save] [Discard]  |
| Name {Inbox summary}   Image [Change]           |
| Description {...}                               |
| Objective {...}                                 |
| Instructions {...}                              |
| Skills                                          |
|   Read mail   [Remove]                          |
|   Post to chat [Remove]        [Add skill]      |
| Required apps                                   |
|   Mail  *Connected*                             |
|   Chat  *Not connected*  [Connect Chat]         |
| Output format: sections in order                |
|   Summary (text)  Items (list)  [Add section]   |
| Schedule  <PAT-9 schedule picker>               |
+-------------------------------------------------+
```

- Content: all fields of the draft, assumptions the platform made, unsupported apps named (FR-12, FR-14) (UX-5).
- Actions: edit in place, add or remove skills and output sections with buttons, connect apps, save, discard. Leaving with unsaved changes asks first (PAT-3, PAT-6).
- States: saving; error marks fields and moves focus; empty fields are marked on save.
- Data: creation session draft, catalog actions per app, connection status.
- Narrow: sections stacked; Save and Discard at the top and repeated at the end. Elements: DS-6, DS-7, DS-8, DS-14.

Reviewed against: 7c46060

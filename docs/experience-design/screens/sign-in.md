# Sign-in (SRF-1)

```
+--------------------------------------------+
| Agent Platform                             |
| Describe a chore. An agent does it.        |
|                                            |
| [Continue with <provider>]                 |
| [Continue with <provider>]                 |
| <Try the demo>                             |
| ~ sign-ups are paused, if they are ~       |
|                                            |
| ~ reason for the last failure, if any ~    |
+--------------------------------------------+
```

- Content: product name, one sentence, one button per identity provider, Try the demo (FR-88), a notice when sign-ups are paused (FR-91), links to the privacy notice and terms (FR-93), a region for the last failure reason (UX-1).
- Actions: choose a provider or Try the demo. No password field.
- States: loading while redirecting; error shows the reason from the [content](../content.md) section (FR-5, FR-8); empty does not occur; partial does not occur.
- Data: none before sign-in.
- Narrow: single column, buttons full width. Elements: DS-5, DS-12.

Reviewed against: 7c46060

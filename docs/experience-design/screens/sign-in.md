# Sign-in (SRF-1)

```
+--------------------------------------------+
| Agent Platform                             |
| Describe a chore. An agent does it.        |
|                                            |
| [Continue with <provider>]                 |
| [Continue with <provider>]                 |
|                                            |
| ~ reason for the last failure, if any ~    |
+--------------------------------------------+
```

- Content: product name, one sentence, one button per identity provider, a region for the last failure reason (UX-1).
- Actions: choose a provider. No password field.
- States: loading while redirecting; error shows the reason from the [content](../content.md) section (FR-5, FR-8); empty does not occur; partial does not occur.
- Data: none before sign-in.
- Narrow: single column, buttons full width. Elements: DS-5, DS-12.

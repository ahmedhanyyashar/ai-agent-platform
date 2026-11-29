# Create agent (SRF-3)

```
+------------------------------------------------+
| Create agent                                   |
| What should the agent do?                      |
| {Describe the chore, including when ...      } |
|                                                |
| Examples: <Summarize my inbox every morning>   |
| Templates: <Inbox digest> <Meeting notes>      |
|            <Channel digest> <Weekly report>    |
| [Continue]                                     |
+------------------------------------------------+

+------------------------------------------------+
| Question 2 of at most 5                        |
| Which calendar do you use?                     |
| (Calendar A)  (Calendar B)  (Other: {     })   |
| [Back]                        [Continue]       |
+------------------------------------------------+
```

- Content: a prompt field with examples and four templates that fill the prompt (FR-96), then one clarification question at a time (PAT-1), then progress while generating (PAT-2) (UX-2, UX-3, UX-4). The limit in the question counter comes from the clarification limit (P-3).
- Actions: Continue is unavailable while the field is empty; Back; Cancel while generating.
- States: loading while the first question or draft is prepared; error keeps prompt and answers with Retry (FR-15); quota refusal uses PAT-11; empty is the blank prompt.
- Data: creation sessions (submit, next question, answer, draft), progress and cancel (CR-13).
- Narrow: single column, options stacked. Elements: DS-6, DS-7, DS-13.

Reviewed against: 7c46060

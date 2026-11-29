# Modules to model gateway (IF-8)

Operations: generate and stream, as in IF-3, called by the creation module, chat module and agent runtime. The gateway enforces per-account and per-run budgets, writes a usage record per call (CR-3) and returns usage with every generated reply. Chat answers stream to the client as UI message chunks (`useChat` over the chat route).

Reviewed against: 7c46060

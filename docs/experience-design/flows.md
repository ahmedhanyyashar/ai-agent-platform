One flow per journey. Each names the surface and state at every point, including the failure exits of the definition's journeys.

## Flow for J-1 Sign up and reach a usable home

```mermaid
flowchart TB
  a["SRF-1 Sign-in: choose a provider"] --> b["Provider authenticates"]
  b -->|"success"| c["Account created, timezone detected"]
  b -->|"failed or cancelled"| a2["SRF-1 with the reason (FR-5)"]
  b -->|"account suspended"| a3["SRF-1 with the suspension notice (FR-8)"]
  c --> d["SRF-2 Home, first visit: the creation prompt and four templates (FR-65)"]
  a -->|"Try the demo"| e["Demo account with the sample workspace (FR-88)"]
  a -->|"Try the demo refused"| a4["SRF-1 with the reason (limit, full or paused)"]
  e --> d
  a -->|"Privacy and terms"| f["SRF-14 Privacy and terms, link back to SRF-1 (FR-93)"]
```

## Flow for J-2 Create an agent from a description

```mermaid
flowchart TB
  a["SRF-3 Prompt entry"] -->|"quota reached"| q["Refusal naming the quota and reset (PAT-11)"]
  a -->|"submit"| b["Clarification, one question at a time (PAT-1)"]
  b -->|"answer"| b
  b -->|"enough information or limit reached"| g["Generating with progress and cancel (PAT-2)"]
  g -->|"failure"| f["SRF-3 keeps prompt and answers, offers retry (FR-15)"]
  f --> g
  g -->|"cancel"| a
  g -->|"draft ready"| d["SRF-4 Draft review"]
```

## Flow for J-3 Review, edit and save a generated agent

```mermaid
flowchart TB
  a["SRF-4 Draft review (PAT-3)"] -->|"edit fields and skills"| a
  a -->|"app not connected"| c["Connect action, flow of J-4"]
  c --> a
  a -->|"leave with unsaved changes"| u["Confirm leaving (PAT-3)"]
  a -->|"save with an empty required field"| e["Field marked, focus moved to it"]
  e --> a
  a -->|"save"| s["SRF-6 Agent, Overview, agent active"]
```

## Flow for J-4 Connect an app an agent needs

```mermaid
flowchart TB
  a["SRF-10 Apps, or connect action on SRF-4 or SRF-6"] -->|"connect"| b["Leave the product to authorize at the app"]
  b -->|"approved"| c["Return to the origin with a success banner (PAT-12); dependent agents clear needs connection"]
  b -->|"denied or app unavailable"| d["Return to the origin with the reason (FR-27)"]
```

## Flow for J-5 Run an agent now and read the result

```mermaid
flowchart TB
  a["SRF-6 or SRF-5: run now"] -->|"paused, needs connection, active run or quota"| r["Refusal naming the condition (FR-84, PAT-11)"]
  a -->|"accepted"| b["SRF-9 Run, status queued then running, steps arriving live (PAT-5)"]
  b -->|"completed"| c["Result sections and output references"]
  b -->|"failed"| f["Failure panel: reason, explanation, next action (PAT-5)"]
```

## Flow for J-6 Schedule an agent and let it run unattended

```mermaid
flowchart TB
  a["SRF-6 Schedule editor (PAT-9)"] -->|"invalid"| e["Field marked with the problem (FR-34)"]
  e --> a
  a -->|"save"| s["Next due time shown on SRF-6 and SRF-5"]
  s --> t["At the due time, a run starts without the user"]
  t -->|"completed"| d["Result on SRF-2 and in SRF-8"]
  t -->|"skipped"| k["Skipped with its reason in SRF-8 and on SRF-6"]
```

## Flow for J-7 Ask an agent about its work

```mermaid
flowchart TB
  a["SRF-7 Chat (PAT-10)"] -->|"send"| r["Reply streams"]
  r -->|"needs a write action"| d["Decline stating chat only reads, with a Run action"]
  r -->|"needs an invalid connection"| c["Names the connection and offers Reconnect (FR-61)"]
```

## Flow for J-8 Pause, resume or delete an agent

```mermaid
flowchart TB
  a["SRF-5 or SRF-6"] -->|"pause or resume"| s["Status changes at once; queued runs noted"]
  a -->|"delete"| d["Confirmation naming consequences (PAT-6)"]
  d -->|"confirm"| x["Agent removed; return to SRF-5"]
  d -->|"cancel"| a
```

## Flow for J-9 Find out why a run failed and recover

```mermaid
flowchart TB
  a["SRF-2 Needs you item, SRF-12 or SRF-8"] --> b["SRF-9 Run with the failure panel and the cause's fix (PAT-5)"]
  b -->|"reconnect"| c["SRF-10 Apps"]
  b -->|"edit instructions"| e["SRF-6 Agent, Setup"]
  b -->|"run again"| r["New run, flow of J-5"]
  c --> r
  e --> r
```

## Flow for J-10 See what all agents did and what runs next

```mermaid
flowchart TB
  a["SRF-2 Home"] --> b["Briefing sentence"]
  b --> n["Needs you: each item with its fix, or All clear (PAT-8)"]
  n --> l["Latest results, read in place (PAT-16)"]
  l --> u["Coming up"]
  n -->|"fix"| x["The fix runs in place, or opens SRF-10"]
  l -->|"Open run"| d["SRF-9 Run"]
```

## Flow for J-11 Suspend an abusive account

```mermaid
flowchart TB
  a["SRF-13 Lookup by metadata"] --> m["Account metadata and failure reasons, no content"]
  m -->|"suspend"| r["Reason required (PAT-13)"]
  r -->|"confirm"| s["Suspended; audit record shown"]
  r -->|"cancel"| m
```

Reviewed against: 7c46060

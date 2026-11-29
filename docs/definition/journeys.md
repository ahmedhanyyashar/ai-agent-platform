Steps are numbered `n`; failure exits are `n.x`.

## J-1 Sign up and reach a usable dashboard

Actor: ACT-1 · Capabilities: CAP-1, CAP-9

1. User opens the product and chooses to sign in.
2. User authenticates with an identity provider (ACT-5).
3. Platform creates the account, detecting the timezone (A-7).
4. Dashboard opens in its empty state offering to create the first agent.

- 2.x Authentication fails or is cancelled: user returns to the sign-in surface with the reason shown.
- 2.y User chooses Try the demo instead: the platform creates a demo account with a sample workspace (BR-34); a refusal (sign-ups paused, too many demo sign-ins, demo full) shows its reason on the sign-in surface.

## J-2 Create an agent from a description

Actor: ACT-1 · Capabilities: CAP-2, CAP-4

1. User opens agent creation and enters a prompt, optionally including schedule wishes.
2. Platform asks clarification questions where the prompt is ambiguous (BR-16), one at a time with selectable answers.
3. User answers; platform generates a draft (BR-17).
4. Draft opens for review (J-3).

- 1.x Quota reached (BR-13): creation is refused and the quota is named.
- 3.x Generation fails: user keeps the prompt and answers and can retry.

## J-3 Review, edit and save a generated agent

Actor: ACT-1 · Capabilities: CAP-2, CAP-3

1. User reads name, image, description, objective, instructions, skills, required apps, output format and schedule.
2. User edits any field, adds or removes skills, changes the image.
3. Required apps not yet connected are shown as not connected with a connect action (J-4).
4. User saves; the agent becomes active (BR-5, BR-17).

- 4.x A required field is empty: save is refused and the field is marked.

## J-4 Connect an app an agent needs

Actor: ACT-1 · Capabilities: CAP-4

1. User chooses to connect an app from an agent or the app list.
2. Platform sends the user to the app's authorization with minimum permissions (BR-26).
3. User approves; the connection appears as connected and dependent agents leave the needs-connection state.

- 2.x User denies or the app is unavailable: connection stays absent and the reason is shown.

## J-5 Run an agent now and read the result

Actor: ACT-1 · Capabilities: CAP-6, CAP-7

1. User chooses run on an active agent (BR-7, BR-4).
2. Run is queued and starts; status updates live.
3. User opens the run to see events as they happen.
4. Run completes; the result and output references are shown (BR-22).

- 1.x Agent paused, needs connection, or a run is active (BR-6): run is refused with the reason.
- 4.x Run fails: failure reason and events are shown (J-9).

## J-6 Schedule an agent and let it run unattended

Actor: ACT-1 · Capabilities: CAP-5, CAP-6

1. User sets a schedule on an agent (BR-27) and saves.
2. At the due time the platform starts a run without the user.
3. Result appears on the dashboard and in the agent's run history.

- 2.x Agent is paused, needs connection, over quota, the daily run cap reached, or previous run still active: run is skipped and recorded with the reason.

## J-7 Ask an agent about its work

Actor: ACT-1 · Capabilities: CAP-8

1. User opens an agent's chat and asks a question.
2. Agent answers from its configuration, run history and read-only access to connected apps (BR-18).

- 2.x Question needs a write action: agent says it cannot do that in chat and points to running the agent.

## J-8 Pause, resume or delete an agent

Actor: ACT-1 · Capabilities: CAP-3

1. User chooses pause, resume or delete on an agent.
2. For delete, user confirms the consequences (BR-11).
3. State changes immediately and is reflected in schedules and the dashboard.

## J-9 Find out why a run failed and recover

Actor: ACT-1 · Capabilities: CAP-6, CAP-4

1. User sees a failed run on the dashboard or run list and opens it.
2. Platform shows the failure reason code, an explanation, and the events up to the failure.
3. User fixes the cause (reconnect an app, edit the instructions) and runs again.

## J-10 See what all agents did and what runs next

Actor: ACT-1 · Capabilities: CAP-9

1. User opens the dashboard.
2. Dashboard shows counts by status, a briefing, latest results and upcoming scheduled runs.

## J-11 Suspend an abusive account

Actor: ACT-3 · Capabilities: CAP-11

1. Operator finds the account through a report or health signal.
2. Operator reviews run metadata and failure reasons without result or chat content (BR-28).
3. Operator suspends the account (BR-25); its schedules stop starting runs and sign-in is refused.

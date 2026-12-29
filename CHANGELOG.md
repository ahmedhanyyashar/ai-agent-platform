# Changelog

All notable changes are listed here, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The project has no release yet, so everything is under Unreleased.

## Unreleased

### Added

- Sign-in with OpenID Connect providers, server-side sessions and a "Try the demo" account with three sample agents and their run history.
- Agent creation from a plain description, with one clarification question at a time, a reviewable draft and four ready-made templates.
- Agent management with versions, pause and resume, and schedules (manual, once, daily, weekly, monthly) in the account's time zone.
- Runs with live events, a result in the agent's output format, a links section, and a failure panel that says what happened and what to do next.
- An action gateway that holds app credentials, checks the run token and permissions, journals every action and repeats only actions that are safe to repeat.
- App adapters for GitHub, Slack and Notion, plus sample mail, documents and chat apps, and a conformance kit for new adapters.
- Dashboard, notifications, agent chat and plan usage limits.
- A five-step tour of the app, offered once on the home page and replayed from the account menu.
- Empty screens name what belongs there and offer the next step.
- A searchable user guide at /guide, one short page for each main task, open without signing in.
- A code tour in the guide that follows one run through the source, from the button to the result.
- Demo accounts get scripted replies, so the demo works without the reasoning service and costs nothing.
- `pnpm demo` starts the local demo in one command, with a one-click operator sign-in that works only there.
- Operator console with suspension, reinstatement and an audit trail.
- Account deletion and automatic retention of finished runs.
- A privacy notice, a terms page, and accessibility checks at WCAG 2.2 AA in light and dark.
- Unit, component, integration and end-to-end tests, including route isolation and adversarial gateway tests.
- MIT license, security policy, decision record and known limitations.

### Changed

- Code comments, migrations and test names describe behavior in plain words.
- Planning and design documents moved out of the repository; `docs/architecture.md` and `docs/decisions.md` remain.

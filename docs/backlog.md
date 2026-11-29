# Backlog

Every family of the product map, with what the product does about it. `done`: built or settled, with where. `deferred`: not now, with the trigger that brings it back. `not applicable`: with the reason.

## Purpose

| Family            | Disposition | Where or why                                                                          |
| ----------------- | ----------- | ------------------------------------------------------------------------------------- |
| Problem framing   | done        | [brief](discovery/brief.md)                                                           |
| Stakeholders      | done        | [actors](definition/actors.md)                                                        |
| Users             | done        | [actors](definition/actors.md), [journeys](definition/journeys.md)                    |
| Value proposition | done        | [positioning](strategy/positioning.md)                                                |
| Scope             | done        | [scope](strategy/scope.md)                                                            |
| Success measures  | done        | [objectives](strategy/objectives.md)                                                  |
| Business model    | done        | [business model](strategy/business-model.md)                                          |
| Constraints       | done        | [brief](discovery/brief.md), [planning inputs](planning/inputs.md)                    |
| Assumptions       | done        | [open questions](definition/open-questions.md), [planning inputs](planning/inputs.md) |
| Risk              | done        | [threats](system-design/threats.md), [strategy decision](strategy/decision.md)        |

## Business

| Family             | Disposition | Where or why                                                                                    |
| ------------------ | ----------- | ----------------------------------------------------------------------------------------------- |
| Operating model    | done        | [business model](strategy/business-model.md), [go-to-market](strategy/go-to-market.md)          |
| Monetisation       | done        | [pricing](strategy/pricing.md); plans without payment (BD-34)                                   |
| Pricing            | done        | [pricing](strategy/pricing.md)                                                                  |
| Customer lifecycle | done        | sign-up to deletion: SL-5, SL-27, SL-47, SL-48                                                  |
| Customer success   | deferred    | when real users are admitted; the learnability test (SL-39) and support path (SL-42) come first |
| Competition        | done        | [positioning](strategy/positioning.md)                                                          |
| Growth             | deferred    | after release 1 ships to real users ([go-to-market](strategy/go-to-market.md))                  |
| Partnerships       | deferred    | when a provider or channel partner is chosen (SP-11, [go-to-market](strategy/go-to-market.md))  |
| Business metrics   | done        | [objectives](strategy/objectives.md); operator service view (SL-28, BD-37)                      |
| Legal              | deferred    | final privacy and terms wording from the owner before real users (SL-50, BD-46)                 |

## Finance

| Family                   | Disposition    | Where or why                                                                                      |
| ------------------------ | -------------- | ------------------------------------------------------------------------------------------------- |
| Revenue                  | done           | [business model](strategy/business-model.md), [pricing](strategy/pricing.md)                      |
| Cost structure           | done           | [business model](strategy/business-model.md)                                                      |
| Infrastructure economics | deferred       | when the hosting provider is chosen (SP-11, SL-2)                                                 |
| AI economics             | deferred       | cost per run measured with the real reasoning service (SL-40, CP-46)                              |
| Budgets                  | done           | model budgets and the run cap in the model gateway (BD-39, P-16)                                  |
| Forecasting              | deferred       | after the load test and cost measurement (SL-33, SL-40)                                           |
| Runway                   | not applicable | no company finances are held in the product                                                       |
| Unit economics           | deferred       | with cost measurement (SL-40)                                                                     |
| Billing                  | deferred       | when a paid plan is offered; plans exist with limits only (BD-34, [pricing](strategy/pricing.md)) |
| Financial reporting      | not applicable | no revenue is recorded in release 1                                                               |
| Vendor dependency        | done           | the model layer swaps provider by configuration (BD-39); hosting adapter (SL-2)                   |
| Spending governance      | deferred       | with the hosting provider and the model key (SP-6, SP-10, SP-11)                                  |

## Marketing

| Family                | Disposition    | Where or why                                                                               |
| --------------------- | -------------- | ------------------------------------------------------------------------------------------ |
| Positioning           | done           | [positioning](strategy/positioning.md)                                                     |
| Product messaging     | done           | [positioning](strategy/positioning.md), [content](experience-design/content.md)            |
| Audience              | done           | [actors](definition/actors.md), [positioning](strategy/positioning.md)                     |
| Brand                 | deferred       | when the product is publicly launched; the design system holds the interface roles (BD-18) |
| Channels              | done           | [go-to-market](strategy/go-to-market.md)                                                   |
| Funnel                | deferred       | when real users are admitted                                                               |
| Content strategy      | deferred       | after launch                                                                               |
| Search marketing      | not applicable | the product is behind sign-in; only sign-in and privacy pages are public                   |
| Campaigns             | deferred       | after launch                                                                               |
| Conversion            | deferred       | when real users are admitted                                                               |
| Lifecycle messaging   | deferred       | needs a mail channel; notifications are in-product only (SL-22)                            |
| Growth loops          | deferred       | after release 1                                                                            |
| Marketing experiments | deferred       | after launch                                                                               |
| Marketing measurement | deferred       | after launch                                                                               |

## Sales

| Family           | Disposition    | Where or why                                                    |
| ---------------- | -------------- | --------------------------------------------------------------- |
| Sales motion     | done           | self-serve, no sales ([go-to-market](strategy/go-to-market.md)) |
| Pipeline         | not applicable | self-serve product                                              |
| Qualification    | not applicable | self-serve product                                              |
| Deal terms       | not applicable | plans are fixed ([pricing](strategy/pricing.md))                |
| Customer handoff | not applicable | self-serve product                                              |

## Requirements

| Family                  | Disposition | Where or why                                                                       |
| ----------------------- | ----------- | ---------------------------------------------------------------------------------- |
| Elicitation             | done        | [brief](discovery/brief.md), [open questions](definition/open-questions.md)        |
| Functional requirements | done        | [capabilities](definition/capabilities/README.md)                                  |
| Business rules          | done        | [business rules](definition/business-rules.md)                                     |
| Use cases               | done        | [journeys](definition/journeys.md)                                                 |
| Domain model            | done        | [domain model](definition/domain-model.md), [glossary](definition/glossary.md)     |
| Requirement quality     | done        | [quality](definition/quality.md)                                                   |
| Prioritization          | done        | [release plan](planning/release-plan.md), [order](planning/order.md)               |
| Change management       | done        | [planning decisions](planning/decisions.md), [build decisions](build/decisions.md) |

## Human-facing design

| Family                   | Disposition | Where or why                                                                                     |
| ------------------------ | ----------- | ------------------------------------------------------------------------------------------------ |
| Interaction design       | done        | [patterns](experience-design/patterns.md), [flows](experience-design/flows.md)                   |
| Information architecture | done        | [surfaces](experience-design/surfaces.md)                                                        |
| Visual design            | done        | [design system](experience-design/design-system.md), BD-18                                       |
| Content design           | done        | [content](experience-design/content.md)                                                          |
| Design systems           | done        | BD-18; stock components and tokens                                                               |
| User research            | deferred    | learnability test with real users (SL-39, [usability plan](experience-design/usability-plan.md)) |
| Human factors            | done        | [accessibility](experience-design/accessibility.md), SL-37 (BD-45)                               |
| Motion and feedback      | done        | states and feedback in [patterns](experience-design/patterns.md)                                 |

## Qualities

| Family               | Disposition    | Where or why                                                                                                             |
| -------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Accessibility        | done           | SL-37, BD-45: axe-core audit of every surface, keyboard journey                                                          |
| Usability            | done           | [usability plan](experience-design/usability-plan.md); screen view G13 ([increment reviews](build/increment-reviews.md)) |
| Learnability         | deferred       | SL-39, with real participants                                                                                            |
| Internationalization | deferred       | English only in release 1; trigger: a second language is wanted ([scope](strategy/scope.md))                             |
| Localization         | deferred       | with internationalization                                                                                                |
| Discoverability      | not applicable | the product is behind sign-in; see search marketing                                                                      |
| Offline capability   | not applicable | agents run on the server; the product needs a connection ([scope](strategy/scope.md))                                    |
| Performance          | done           | [quality drivers](system-design/quality-drivers.md); load test deferred to SL-33                                         |
| Scalability          | deferred       | demonstrated by the load and burst test (SL-33) once the provider is chosen                                              |
| Availability         | deferred       | staging checks and operational readiness (SL-2, SL-42)                                                                   |
| Reliability          | done           | retries and side-effect safety (SL-19, BD-29), watchdog and reconciliation (SL-12, SL-16)                                |
| Resilience           | done           | gateway classifies transient failures, repeats only safe calls (BD-29)                                                   |
| Durability           | done           | one database with row-level security ([data](system-design/data.md))                                                     |
| Consistency          | done           | transactions and unique indexes per run and due time (BD-28)                                                             |
| Recoverability       | deferred       | backup and restore drill with the provider (SL-2, SL-42)                                                                 |
| Security             | done           | see the security group                                                                                                   |
| Privacy              | done           | retention and deletion (SL-27, SL-29, BD-36, BD-40), notice (SL-50)                                                      |
| Compliance           | deferred       | when regulated customers or real personal data are admitted                                                              |
| Auditability         | done           | operator audit records (SL-28, BD-37); journal of every action (SL-7)                                                    |
| Safety               | done           | permission snapshot, read-only mode, adversarial suite (SL-7, SL-32, BD-44)                                              |
| Fairness             | not applicable | the product ranks and scores no person                                                                                   |
| Transparency         | done           | run events, failure panel, reasons (SL-14)                                                                               |
| Trust                | done           | confirmations, plain failure reasons, privacy notice (SL-14, SL-50)                                                      |
| Observability        | done           | correlation ids, logs, metrics (SL-4)                                                                                    |
| Operability          | deferred       | runbooks and drills (SL-42)                                                                                              |
| Supportability       | deferred       | support path (SL-42); support count in the operator console (SL-28)                                                      |
| Cost efficiency      | deferred       | cost measurement and tuning (SL-40)                                                                                      |
| Energy efficiency    | not applicable | no design driver for this product                                                                                        |
| Maintainability      | done           | module map with import-boundary lint ([architecture](system-design/architecture.md))                                     |
| Testability          | done           | [verification plan](planning/verification-plan.md); fake model and adapters                                              |
| Extensibility        | done           | adapter contract and conformance kit (SL-6, SL-41, BD-41)                                                                |
| Configurability      | done           | parameters and environment schema ([conventions](build/conventions.md))                                                  |
| Portability          | done           | provider adapters behind one interface; hosting adapter (SL-2)                                                           |
| Compatibility        | done           | browser matrix, narrow width (SL-38, BD-46)                                                                              |
| Interoperability     | done           | adapter contract (IF-2), OAuth apps                                                                                      |
| Longevity            | done           | decisions recorded ([build decisions](build/decisions.md)); migrations kept                                              |

## Architecture

| Family                 | Disposition | Where or why                                                                                         |
| ---------------------- | ----------- | ---------------------------------------------------------------------------------------------------- |
| Architectural styles   | done        | modular monolith with worker and gateway ([architecture](system-design/architecture.md))             |
| Decomposition          | done        | module map ([architecture](system-design/architecture.md))                                           |
| Boundaries             | done        | import-boundary lint, gateway bundle rule                                                            |
| Coupling               | done        | allowed dependencies checked in CI                                                                   |
| Cohesion               | done        | module per concern ([architecture](system-design/architecture.md))                                   |
| Abstraction            | done        | adapter contract, model layer (BD-39)                                                                |
| Information hiding     | done        | credentials readable only by the gateway identity (BD-32, BD-43)                                     |
| Interface design       | done        | [interfaces](system-design/interfaces)                                                               |
| API design             | done        | `/api/v1` routes ([interfaces](system-design/interfaces))                                            |
| State management       | done        | state in the database; client state per screen                                                       |
| Concurrency            | done        | leased queue, advisory locks, unique indexes (BD-28)                                                 |
| Distribution           | done        | web, worker and gateway as separate processes ([runtime](system-design/runtime.md))                  |
| Messaging              | done        | the run queue in the database; no broker by decision ([architecture](system-design/architecture.md)) |
| Caching                | deferred    | when measurements show a read path too slow (SL-33)                                                  |
| Integration            | done        | adapters for GitHub, Slack, Notion and sample apps (SL-6, SL-41, SL-47)                              |
| Error handling         | done        | reasons and explanations for every failure (SL-14, BD-29)                                            |
| Multi-tenancy          | done        | row-level security per account, route isolation suite (SL-30, BD-42)                                 |
| Extension mechanisms   | done        | the adapter contract                                                                                 |
| Design patterns        | done        | recorded where used in the blueprint                                                                 |
| Architecture decisions | done        | [build decisions](build/decisions.md), [system design decisions](system-design/decisions.md)         |
| Trade-off analysis     | done        | [quality drivers](system-design/quality-drivers.md), [technology](system-design/technology.md)       |
| Evolutionary design    | done        | extraction-ready modules ([architecture](system-design/architecture.md))                             |

## Data

| Family           | Disposition    | Where or why                                                                                                             |
| ---------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Data modeling    | done           | [data](system-design/data.md), [domain model](definition/domain-model.md)                                                |
| Storage choice   | done           | PostgreSQL with a local vault in development and a provider vault in staging ([technology](system-design/technology.md)) |
| Query design     | done           | repositories per table; indexes with each feature                                                                        |
| Transactions     | done           | account scope is one transaction; system identities per task                                                             |
| Schema evolution | done           | generated migrations, journal in `drizzle/migrations`                                                                    |
| Data lifecycle   | done           | retention, demo expiry, deletion (SL-27, SL-29, SL-48, BD-36, BD-40)                                                     |
| Data quality     | done           | validation at the API and database constraints                                                                           |
| Data governance  | done           | roles per identity, row-level security, audit records                                                                    |
| Search           | not applicable | no free-text search in release 1 ([scope](strategy/scope.md))                                                            |
| Analytics        | deferred       | product analytics when real users are admitted; the operator view covers service health (SL-28)                          |
| Identity         | done           | accounts and identities, sign-in providers (SL-5)                                                                        |

## Security

| Family                   | Disposition | Where or why                                                                           |
| ------------------------ | ----------- | -------------------------------------------------------------------------------------- |
| Threat modeling          | done        | [threats](system-design/threats.md)                                                    |
| Authentication           | done        | OIDC sign-in, sessions, demo sign-in (SL-5)                                            |
| Authorization            | done        | account scope and row-level security (SL-30)                                           |
| Cryptography use         | done        | credential vault with envelope encryption; run tokens                                  |
| Input handling           | done        | schema validation at every route; adapter argument checks                              |
| Supply chain             | done        | lockfile, secret scan and pipeline gates ([stages](../ops/pipeline/stages.json))       |
| Vulnerability management | deferred    | dependency audit in the pipeline once staging exists (SL-2)                            |
| Abuse prevention         | done        | demo limits, usage limits, suspension, planted-instruction suite (SL-25, SL-26, SL-32) |

## Construction

| Family                   | Disposition | Where or why                                                            |
| ------------------------ | ----------- | ----------------------------------------------------------------------- |
| Programming paradigms    | done        | [conventions](build/conventions.md)                                     |
| Type systems             | done        | strict TypeScript, Zod at boundaries                                    |
| Code organization        | done        | module map, [blueprint](build/blueprint.md)                             |
| Naming                   | done        | [conventions](build/conventions.md), [glossary](definition/glossary.md) |
| Readability              | done        | lint and format in CI                                                   |
| Code complexity          | done        | lint rules in `eslint.config.mjs`                                       |
| Defensive programming    | done        | validation at boundaries, refusals journaled                            |
| Dependency management    | done        | latest majors, lockfile ([conventions](build/conventions.md))           |
| Configuration management | done        | environment schema, `ops/environments`                                  |
| Secrets management       | done        | vault, `scan:secrets` gate                                              |
| Version control          | done        | conventional commits, hooks ([CONTRIBUTING](../CONTRIBUTING.md))        |
| Code review              | done        | pull request per increment ([CONTRIBUTING](../CONTRIBUTING.md))         |
| Refactoring              | done        | ongoing, with the checks                                                |
| Technical debt           | done        | [backlog](backlog.md) and the deferred rows of the review records       |
| Build systems            | done        | Next.js build and the worker and gateway bundles                        |
| Tooling                  | done        | pnpm scripts in `package.json`                                          |
| Code generation          | done        | migrations and route types are generated                                |
| Reuse                    | done        | stock UI components, shared adapter helpers                             |

## Verification

| Family                | Disposition    | Where or why                                                                                   |
| --------------------- | -------------- | ---------------------------------------------------------------------------------------------- |
| Test strategy         | done           | [verification plan](planning/verification-plan.md)                                             |
| Unit testing          | done           | Vitest unit and component projects                                                             |
| Integration testing   | done           | integration project on the test database                                                       |
| End-to-end testing    | done           | Playwright journeys, four projects (BD-31, BD-46)                                              |
| Property testing      | deferred       | when a parser or the schedule evaluator shows a defect class examples miss                     |
| Contract testing      | done           | adapter conformance kit (SL-41, BD-41)                                                         |
| Performance testing   | deferred       | load and burst test after the provider is chosen (SL-33)                                       |
| Security testing      | done           | isolation, credential scan, adversarial suite (SL-30, SL-31, SL-32)                            |
| Accessibility testing | done           | SL-37, BD-45                                                                                   |
| Static analysis       | done           | lint, typecheck, secret scan                                                                   |
| Formal methods        | not applicable | no safety-critical logic                                                                       |
| Test data             | done           | two-account seeds, canaries, fake model                                                        |
| Debugging             | done           | correlation ids and structured logs (SL-4)                                                     |
| Validation            | deferred       | learnability test and the draft quality measure with the real service (SL-39, SP-6)            |
| Acceptance            | done           | slice records and increment reviews ([slice records](build/slice-records.md))                  |
| Quality metrics       | done           | verification plan targets and their evidence ([increment reviews](build/increment-reviews.md)) |

## Delivery and operations

| Family                 | Disposition    | Where or why                                                                            |
| ---------------------- | -------------- | --------------------------------------------------------------------------------------- |
| Continuous integration | done           | `ops/pipeline` stages and gates                                                         |
| Continuous delivery    | deferred       | staging deploy with the provider (SL-2, CP-39)                                          |
| Release strategy       | done           | [release plan](planning/release-plan.md)                                                |
| Environments           | done           | `ops/environments` development and staging                                              |
| Infrastructure as code | deferred       | `ops/infra` with the provider (SL-2)                                                    |
| Containerization       | done           | `docker/compose.yaml` for the development database                                      |
| Hosting                | deferred       | provider choice SP-11                                                                   |
| Networking             | deferred       | gateway reachable only on the private network, enforced with the provider (BD-32, SL-2) |
| Monitoring             | deferred       | signals exist (SL-4); dashboards with the provider (SL-42)                              |
| Alerting               | deferred       | with operational readiness (SL-42)                                                      |
| Incident response      | deferred       | runbooks and drills (SL-42)                                                             |
| Capacity planning      | deferred       | after the load test (SL-33)                                                             |
| Backup                 | deferred       | with the provider (SL-2, SL-42)                                                         |
| Disaster recovery      | deferred       | restore drill (SL-42)                                                                   |
| Cost management        | deferred       | with cost measurement (SL-40)                                                           |
| Migration              | done           | migrations run by `pnpm db:migrate` and the staged deploy                               |
| Deprecation            | not applicable | no released interface to retire yet; trigger: first public API version change           |
| Support operations     | deferred       | support path (SL-42); operator console (SL-28)                                          |

## Process and people

| Family               | Disposition    | Where or why                                                                             |
| -------------------- | -------------- | ---------------------------------------------------------------------------------------- |
| Lifecycle models     | done           | increments and checkpoints ([order](planning/order.md), [blueprint](build/blueprint.md)) |
| Planning             | done           | [planning](planning/slices.md), [release plan](planning/release-plan.md)                 |
| Estimation           | done           | slice sizes ([slices](planning/slices.md))                                               |
| Work tracking        | done           | [slice records](build/slice-records.md), handoff                                         |
| Team structure       | not applicable | one owner and agents                                                                     |
| Collaboration        | done           | pull request per increment ([CONTRIBUTING](../CONTRIBUTING.md))                          |
| Documentation        | done           | the docs folders; `AGENTS.md`                                                            |
| Knowledge management | done           | decisions and glossary                                                                   |
| Onboarding           | done           | [README](README.md), `AGENTS.md`                                                         |
| Retrospectives       | not applicable | the increment reviews carry what a retrospective would                                   |
| Delivery metrics     | not applicable | single owner; history in `git log`                                                       |
| Governance           | done           | owner approval of decisions ([build decisions](build/decisions.md))                      |
| Licensing            | deferred       | when the repository is shared; trigger: first external contributor or publication        |
| Ethics               | done           | read-only chat, permission snapshot, privacy notice (BD-33, SL-50)                       |

## Product kinds

| Family                  | Disposition    | Where or why                                                                                         |
| ----------------------- | -------------- | ---------------------------------------------------------------------------------------------------- |
| Web application         | done           | the web interface ([surfaces](experience-design/surfaces.md))                                        |
| Mobile application      | not applicable | the web interface works at 360 pixels (SL-38); no native app is planned ([scope](strategy/scope.md)) |
| Desktop application     | not applicable | web only ([scope](strategy/scope.md))                                                                |
| Command-line tool       | not applicable | no command-line surface for users                                                                    |
| Library                 | not applicable | the product is a service, not a package                                                              |
| Backend service         | done           | web, worker and gateway ([architecture](system-design/architecture.md))                              |
| Data pipeline           | not applicable | no analytical pipeline in release 1                                                                  |
| Machine learning system | not applicable | no model is trained; a hosted model is called                                                        |
| Agent system            | done           | runs, permission snapshot, journal, read-only mode (SL-7, SL-12, BD-33)                              |
| AI-assisted application | done           | creation from a description, chat, draft review (SL-10, SL-24)                                       |
| Embedded system         | not applicable | no hardware                                                                                          |
| Real-time system        | not applicable | live run events are best effort, no deadline ([runtime](system-design/runtime.md))                   |
| Game                    | not applicable | not a game                                                                                           |
| Platform                | deferred       | third-party adapters and a public API when outside developers are wanted (release 2, SL-51)          |

## Foundations

| Family                              | Disposition    | Where or why                                                                          |
| ----------------------------------- | -------------- | ------------------------------------------------------------------------------------- |
| Algorithms                          | not applicable | no custom algorithm beyond the schedule evaluator (SL-15)                             |
| Data structures                     | not applicable | standard structures only                                                              |
| Computational complexity            | not applicable | no hot path of super-linear cost; the load test covers throughput (SL-33)             |
| Computer architecture               | not applicable | the product depends on no hardware behaviour                                          |
| Operating systems                   | not applicable | runs in containers on the host's system                                               |
| Computer networks                   | not applicable | standard HTTP; the gateway's private network is in Networking above                   |
| Programming language theory         | not applicable | the language is chosen in [technology](system-design/technology.md)                   |
| Formal logic                        | not applicable | no formal proofs are needed                                                           |
| Systems thinking                    | done           | [architecture](system-design/architecture.md) and [runtime](system-design/runtime.md) |
| Essential and accidental complexity | done           | the simplest form that meets the drivers (BD records)                                 |
| Economics of software               | done           | [business model](strategy/business-model.md)                                          |
| Empirical research                  | deferred       | learnability test with real participants (SL-39)                                      |

Reviewed against: 7c46060

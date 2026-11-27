## BD-1 Skeleton adapter lives in the gateway

Context: the walking skeleton calls a fake adapter through the action gateway (SL-1), locally and in staging. The adapters unit (MOD-10) is created later (SL-6), and the test support folder is not part of any deployable.

Options: (1) the gateway imports the test fake from `tests/support`; (2) a minimal adapter file in the gateway, re-exported by the test support; (3) create MOD-10 early.

Decision: option 2. The adapter is `src/gateway/fake-adapter.ts`; `tests/support/fake-adapter.ts` re-exports it. SL-6 moves it into MOD-10 as the connector test kit's reference adapter.

Reason: the deployed gateway imports nothing from tests, and no later unit is created early.

Reverse: move the file into MOD-10 and point both imports at it.

## BD-2 One configuration layer with an environment factory per application

Context: three applications (web, worker, gateway) read different variables.

Decision: `src/lib/config` holds one validation schema per application, built with Zod through the environment package, and `loadConfig(app)` returns the validated environment with the behavioral parameters. No other file reads `process.env`.

Reason: one place to see and test every variable; a missing or malformed value stops the boot of that application only.

## BD-3 Test projects by file name

Context: tests of three kinds run with different environments.

Decision: three Vitest projects: `unit` (`*.test.ts`, Node), `component` (`*.test.tsx`, a DOM environment, shared setup file) and `integration` (`*.integration.test.ts`, Node, needs the test database). `pnpm test` runs unit and component; `pnpm test:integration` runs integration.

Reason: the default test command needs no database, and a test's kind is visible from its name.

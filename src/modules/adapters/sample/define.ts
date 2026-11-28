import type {
  ActionDefinition,
  Adapter,
  PerformInput,
  PerformOutcome,
} from "../contract"

type Handler = (args: Record<string, unknown>) => unknown

// A simulated app: actions over seeded data, no network call and no
// credential. A write action only confirms; nothing outside the run changes.
export function defineSample(spec: {
  app: string
  name: string
  actions: (ActionDefinition & { run: Handler })[]
}): Adapter {
  return {
    app: spec.app,
    name: spec.name,
    requiresCredential: false,
    actions: spec.actions.map(
      ({ run: _run, ...action }) => action
    ),
    scopesFor: () => [],
    authorization: null,
    async perform(
      input: PerformInput
    ): Promise<PerformOutcome> {
      const action = spec.actions.find(
        (a) => a.id === input.action
      )
      if (!action) {
        return {
          status: "refused",
          reason: `unknown action ${input.action}`,
        }
      }
      return {
        status: "performed",
        result: action.run(input.arguments),
      }
    },
  }
}

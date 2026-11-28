// A read-only run (chat) may not perform a write action.
export function modeAllows(
  mode: "run" | "read_only",
  kind: "read" | "write"
) {
  return mode === "run" || kind === "read"
}

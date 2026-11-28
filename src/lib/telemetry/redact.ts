const removed = "[removed]"
const hidden = "[redacted]"

// Fields that hold a credential are hidden; fields that hold what a person
// wrote or what an app returned are removed. Logs never carry either.
const credentialKey =
  /token|secret|password|passwd|authorization|api[-_]?key|credential|cookie|signature/i
const contentKey =
  /^(prompt|content|text|body|result|results|output|messages?|arguments|args|draft|summary)$/i

// Credentials that appear inside a string, such as an error message.
const credentialText: [RegExp, string][] = [
  [/(:\/\/[^/\s:@]+:)[^@\s/]+@/g, "$1[redacted]@"],
  [/\bBearer\s+[\w.~+/=-]+/gi, `Bearer ${hidden}`],
  [/\bsk-[\w-]{8,}/g, hidden],
  [/\b(?:xox[abprs]|ghp|gho|ghs)[-_][\w-]{8,}/g, hidden],
  [/\bAKIA[0-9A-Z]{16}\b/g, hidden],
]

function redactText(text: string) {
  return credentialText.reduce(
    (out, [pattern, to]) => out.replace(pattern, to),
    text
  )
}

export function redact(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return redactText(value)
  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactText(value.message),
    }
  }
  if (
    depth > 6 ||
    value === null ||
    typeof value !== "object"
  ) {
    return typeof value === "object" ? null : value
  }
  if (Array.isArray(value)) {
    return value.map((item) => redact(item, depth + 1))
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      credentialKey.test(key)
        ? hidden
        : contentKey.test(key)
          ? removed
          : redact(item, depth + 1),
    ])
  )
}

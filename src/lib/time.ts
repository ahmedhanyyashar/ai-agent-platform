// Every time shown to a person, in the account's time zone (FR-2): a date
// with the time of day, or the time alone. An unknown zone shows UTC.
export function formatTime(
  at: Date | string,
  timeZone: string,
  style: "date-time" | "time" = "date-time"
) {
  const options: Intl.DateTimeFormatOptions =
    style === "time"
      ? { timeStyle: "medium" }
      : { dateStyle: "medium", timeStyle: "short" }
  try {
    return new Intl.DateTimeFormat("en-GB", {
      ...options,
      timeZone,
    }).format(new Date(at))
  } catch {
    return new Intl.DateTimeFormat("en-GB", {
      ...options,
      timeZone: "UTC",
    }).format(new Date(at))
  }
}

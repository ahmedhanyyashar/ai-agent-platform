import type { Schedule } from "@/lib/contracts"

export const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
]

// DS-14: the schedule in words, so the choice can be checked at a glance.
export function describeSchedule(schedule: Schedule) {
  switch (schedule.kind) {
    case "manual":
      return "Runs only when you start it."
    case "once":
      return schedule.at
        ? `Runs once on ${schedule.at.replace("T", " at ")}.`
        : "Choose a date and time."
    case "daily":
      return `Runs every day at ${schedule.time}.`
    case "weekly":
      return `Runs every ${[...schedule.days]
        .sort()
        .map((d) => weekdays[d])
        .join(", ")} at ${schedule.time}.`
    case "monthly":
      return `Runs on day ${schedule.day} of every month at ${schedule.time}.`
  }
}

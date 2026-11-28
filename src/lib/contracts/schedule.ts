import { z } from "zod"

const time = z
  .string()
  .regex(
    /^([01]\d|2[0-3]):[0-5]\d$/,
    "A time like 09:00 is needed."
  )

// ENT-6: manual only, once, or recurring daily, weekly on chosen days, or
// monthly on a day, each in a timezone. Weekdays are 0 (Monday) to 6
// (Sunday). `at` is a local date and time in the schedule's timezone.
export const schedule = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("manual") }),
  z.object({
    kind: z.literal("once"),
    at: z
      .string()
      .regex(
        /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/,
        "A date and time are needed."
      ),
    timezone: z.string().optional(),
  }),
  z.object({
    kind: z.literal("daily"),
    time,
    timezone: z.string().optional(),
  }),
  z.object({
    kind: z.literal("weekly"),
    days: z
      .array(z.number().int().min(0).max(6))
      .min(1, "Choose at least one day."),
    time,
    timezone: z.string().optional(),
  }),
  z.object({
    kind: z.literal("monthly"),
    day: z.number().int().min(1).max(31),
    time,
    timezone: z.string().optional(),
  }),
])
export type Schedule = z.infer<typeof schedule>

export const manualSchedule: Schedule = { kind: "manual" }

// A configuration may carry the text "manual" for a schedule that was never
// set.
export const scheduleInput = z
  .preprocess(
    (value) =>
      value === "manual" ? manualSchedule : value,
    schedule
  )
  .default(manualSchedule)

// The schedule as stored in a configuration version: its JSON text, or
// "manual".
export function parseStoredSchedule(
  stored: string
): Schedule {
  try {
    const parsed = schedule.safeParse(JSON.parse(stored))
    return parsed.success ? parsed.data : manualSchedule
  } catch {
    return manualSchedule
  }
}

"use client"

import { ErrorState } from "@/components/error-state"

// keeps the console's shell; home is the console
export default function OperatorError(props: {
  error: unknown
  retry: () => void
}) {
  return <ErrorState {...props} home="/operator" />
}

// PostgreSQL error code of a violated unique constraint; the driver error
// may be wrapped by the ORM.
export function isUniqueViolation(error: unknown) {
  const code = (e: unknown) =>
    (e as { code?: string } | undefined)?.code
  return (
    code(error) === "23505" ||
    code(
      (error as { cause?: unknown } | undefined)?.cause
    ) === "23505"
  )
}

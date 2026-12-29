import { Sparkles } from "lucide-react"
import type { Route } from "next"
import Link from "next/link"

// The public page: the wordmark, one column on the page background and a
// footer of plain links.
export default function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-2xl flex-col px-4 py-8 sm:px-6 sm:py-12">
      <Link
        href="/sign-in"
        className="mb-12 flex w-fit items-center gap-2 font-semibold text-foreground no-underline"
      >
        <span className="grid size-5.5 place-items-center rounded-md bg-primary text-primary-foreground">
          <Sparkles
            aria-hidden="true"
            className="size-3.5"
          />
        </span>
        Agent Platform
      </Link>
      <div className="flex-1">{children}</div>
      <footer className="mt-12 flex gap-4 text-xs">
        <Link href="/privacy">Privacy and terms</Link>
        <Link href={"/guide" as Route}>Help</Link>
      </footer>
    </div>
  )
}

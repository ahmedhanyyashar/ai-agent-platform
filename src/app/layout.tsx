import type { Metadata } from "next"

export const metadata: Metadata = {
  title: {
    default: "AI Agent Platform",
    template: "%s | AI Agent Platform",
  },
  description: "An AI agent platform.",
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

"use client"

import { ThemeProvider as Provider } from "next-themes"

// Light and dark follow the system setting (DS-3).
export function ThemeProvider({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Provider
      attribute="class"
      defaultTheme="system"
      enableSystem
    >
      {children}
    </Provider>
  )
}

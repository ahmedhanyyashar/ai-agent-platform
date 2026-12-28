import { DocsLayout } from "fumadocs-ui/layouts/docs"
import { RootProvider } from "fumadocs-ui/provider/next"
import { Sparkles } from "lucide-react"

import { guideSource } from "@/lib/guide"

import "./guide.css"

// The guide is public, so it can be read before signing in. The theme comes
// from the root layout.
export default function GuideLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <RootProvider
      theme={{ enabled: false }}
      search={{ options: { api: "/api/guide-search" } }}
    >
      <DocsLayout
        tree={guideSource.getPageTree()}
        nav={{
          url: "/guide",
          title: (
            <>
              <span className="grid size-5.5 place-items-center rounded-md bg-primary text-primary-foreground">
                <Sparkles
                  aria-hidden="true"
                  className="size-3.5"
                />
              </span>
              Guide
            </>
          ),
        }}
        links={[{ text: "Open the app", url: "/" }]}
      >
        {children}
      </DocsLayout>
    </RootProvider>
  )
}

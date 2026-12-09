"use client"

import { useRouter } from "next/navigation"

import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

// One section that could not load: its own banner with Try again,
// while the rest of the page stays.
export function SectionError({ name }: { name: string }) {
  const router = useRouter()
  return (
    <section className="flex flex-col gap-3">
      <h2>{name}</h2>
      <Alert variant="destructive">
        <AlertDescription>
          {name} could not be loaded.
        </AlertDescription>
      </Alert>
      <div>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.refresh()}
        >
          Try again
        </Button>
      </div>
    </section>
  )
}

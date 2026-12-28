"use client"

import { Compass } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"

import { markTourSeen, useTourSeen } from "./seen"
import { useStartTour } from "./tour-provider"

// Offered once on the home page; it never takes the screen over by itself.
export function TourInvite() {
  const seen = useTourSeen()
  const start = useStartTour()
  if (seen) return null
  return (
    <Item variant="outline" className="enter">
      <ItemMedia variant="icon">
        <Compass aria-hidden="true" />
      </ItemMedia>
      <ItemContent className="min-w-48">
        <ItemTitle>New here?</ItemTitle>
        <ItemDescription>
          A one-minute tour shows where everything is.
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <Button
          size="sm"
          variant="ghost"
          onClick={markTourSeen}
        >
          Not now
        </Button>
        <Button size="sm" onClick={start}>
          Take the tour
        </Button>
      </ItemActions>
    </Item>
  )
}

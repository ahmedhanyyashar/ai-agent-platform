"use client"

import {
  getPreRef,
  InnerPre,
  InnerToken,
  type AnnotationHandler,
  type CustomPreProps,
} from "codehike/code"
import {
  calculateTransitions,
  getStartingSnapshot,
  type TokenTransitionsSnapshot,
} from "codehike/utils/token-transitions"
import { Component, type RefObject } from "react"

const durationMs = 450

// Measures the tokens before the code changes and animates each from where
// it was. A visitor who asked for less motion gets the new code at once.
class SmoothPre extends Component<CustomPreProps> {
  ref: RefObject<HTMLPreElement>

  constructor(props: CustomPreProps) {
    super(props)
    this.ref = getPreRef(props) as RefObject<HTMLPreElement>
  }

  getSnapshotBeforeUpdate() {
    return getStartingSnapshot(this.ref.current!)
  }

  componentDidUpdate(
    previous: CustomPreProps,
    _state: unknown,
    snapshot: TokenTransitionsSnapshot
  ) {
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return
    }
    for (const {
      element,
      keyframes,
      options,
    } of calculateTransitions(
      this.ref.current!,
      snapshot
    )) {
      const { translateX, translateY, color, opacity } =
        keyframes
      element.animate(
        {
          ...(color && { color }),
          ...(opacity && { opacity }),
          ...(translateX &&
            translateY && {
              translate: [
                `${translateX[0]}px ${translateY[0]}px`,
                `${translateX[1]}px ${translateY[1]}px`,
              ],
            }),
        },
        {
          duration: options.duration * durationMs,
          delay: options.delay * durationMs,
          easing: options.easing,
          fill: "both",
        }
      )
    }
  }

  render() {
    return (
      <InnerPre
        merge={this.props}
        style={{ position: "relative" }}
      />
    )
  }
}

export const tokenTransitions: AnnotationHandler = {
  name: "token-transitions",
  PreWithRef: SmoothPre,
  Token: (props) => (
    <InnerToken
      merge={props}
      style={{ display: "inline-block" }}
    />
  ),
}

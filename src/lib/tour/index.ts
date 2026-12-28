import { driver } from "driver.js"

// A guided tour over marked elements, spanning routes. The steps are data and
// the router is passed in, so nothing here knows the application.
export type TourStep = {
  path: string
  // CSS selector of the element the step points at
  target: string
  title: string
  body: string
}

export type TourOptions = {
  currentPath: string
  navigate: (path: string) => void
  // loads a page ahead of the step that needs it
  prefetch: (path: string) => void
  animate: boolean
  onEnd: () => void
}

export type Tour = {
  // the route of the step on screen
  path: () => string
  stop: () => void
}

const disclosure = [
  "aria-haspopup",
  "aria-expanded",
  "aria-controls",
]
// how long a step waits for its element after a route change
const waitMs = 5000

export function runTour(
  steps: TourStep[],
  {
    currentPath,
    navigate,
    prefetch,
    animate,
    onEnd,
  }: TourOptions
): Tour {
  let path = currentPath

  function show(index: number) {
    const step = steps[index]
    if (!step || step.path === path) return
    path = step.path
    navigate(path)
  }

  const tour = driver({
    steps: steps.map((step) => ({
      element: step.target,
      popover: {
        title: step.title,
        description: step.body,
      },
    })),
    animate,
    duration: 320,
    smoothScroll: animate,
    waitForElement: waitMs,
    disableActiveInteraction: true,
    overlayColor: "var(--overlay)",
    overlayOpacity: 1,
    stagePadding: 8,
    stageRadius: 12,
    popoverClass: "app-tour",
    showProgress: true,
    progressText: "{{current}} of {{total}}",
    nextBtnText: "Next",
    prevBtnText: "Back",
    doneBtnText: "Done",
    onNextClick: (_element, _step, { index = 0 }) => {
      show(index + 1)
      tour.moveNext()
    },
    onPrevClick: (_element, _step, { index = 0 }) => {
      show(index - 1)
      tour.movePrevious()
    },
    // the library marks the highlighted element as a disclosure button, which
    // ARIA does not allow on a plain section (WCAG 4.1.2)
    onHighlighted: (element, _step, { index = 0 }) => {
      const next = steps[index + 1]
      if (next && next.path !== path) prefetch(next.path)
      for (const name of disclosure)
        element?.removeAttribute(name)
    },
    // the library leaves an element that is inside the viewport where it is,
    // even under a fixed bar, so each step is centred here
    onHighlightStarted: (element) =>
      element?.scrollIntoView({
        block: "center",
        behavior: animate ? "smooth" : "auto",
      }),
    onDestroyed: onEnd,
  })

  show(0)
  tour.drive()

  return { path: () => path, stop: () => tour.destroy() }
}

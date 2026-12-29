import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import { runTour, type TourStep } from "."

const tour = {
  drive: vi.fn(),
  moveNext: vi.fn(),
  movePrevious: vi.fn(),
  destroy: vi.fn(),
}
let config: {
  onNextClick: (...args: unknown[]) => void
  onPrevClick: (...args: unknown[]) => void
}

vi.mock("driver.js", () => ({
  driver: (given: typeof config) => {
    config = given
    return tour
  },
}))

const step = (path: string): TourStep => ({
  path,
  target: "#target",
  title: path,
  body: path,
})

describe("guided tour", () => {
  const navigate = vi.fn()
  const start = (currentPath: string) =>
    runTour([step("/"), step("/a"), step("/a")], {
      currentPath,
      navigate,
      prefetch: () => {},
      animate: false,
      onEnd: () => {},
    })

  beforeEach(() => vi.clearAllMocks())

  it("opens the first step's page before showing it", () => {
    start("/elsewhere")
    expect(navigate).toHaveBeenCalledWith("/")
    expect(tour.drive).toHaveBeenCalled()
  })

  it("changes page only when a step is on another one", () => {
    const running = start("/")
    expect(navigate).not.toHaveBeenCalled()
    config.onNextClick(undefined, {}, { index: 0 })
    config.onNextClick(undefined, {}, { index: 1 })
    expect(navigate.mock.calls).toEqual([["/a"]])
    expect(tour.moveNext).toHaveBeenCalledTimes(2)
    expect(running.path()).toBe("/a")
  })

  it("returns to the earlier page on back", () => {
    start("/")
    config.onNextClick(undefined, {}, { index: 0 })
    config.onPrevClick(undefined, {}, { index: 1 })
    expect(navigate.mock.calls).toEqual([["/a"], ["/"]])
    expect(tour.movePrevious).toHaveBeenCalled()
  })
})

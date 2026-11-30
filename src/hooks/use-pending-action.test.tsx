import { act, renderHook } from "@testing-library/react"
import {
  afterEach,
  beforeEach,
  expect,
  it,
  vi,
} from "vitest"

import { usePendingAction } from "./use-pending-action"

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

it("ED-19: ignores a second click, shows the spinner late and keeps it", async () => {
  const { result } = renderHook(() => usePendingAction())
  let finish = () => {}
  const action = vi.fn(
    () => new Promise<void>((r) => (finish = r))
  )
  act(() => void result.current.run(action))
  act(() => void result.current.run(action))
  expect(action).toHaveBeenCalledTimes(1)
  expect(result.current.busy).toBe(true)
  expect(result.current.spinner).toBe(false)
  await act(() => vi.advanceTimersByTimeAsync(150))
  expect(result.current.spinner).toBe(true)
  finish()
  await act(() => vi.advanceTimersByTimeAsync(300))
  expect(result.current.spinner).toBe(true)
  await act(() => vi.advanceTimersByTimeAsync(250))
  expect(result.current.busy).toBe(false)
})

it("ED-19: a fast request never shows the spinner", async () => {
  const { result } = renderHook(() => usePendingAction())
  await act(async () => {
    const done = result.current.run(async () => {})
    await vi.advanceTimersByTimeAsync(10)
    await done
  })
  expect(result.current.spinner).toBe(false)
  expect(result.current.busy).toBe(false)
})

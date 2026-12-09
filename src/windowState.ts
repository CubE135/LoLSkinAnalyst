export type Rect = { x: number; y: number; width: number; height: number }
export type Size = { width: number; height: number }
export type WindowState = Size & { x?: number; y?: number; maximized: boolean }

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const contains = (area: Rect, x: number, y: number) =>
  x >= area.x && x < area.x + area.width && y >= area.y && y < area.y + area.height

/**
 * Turns whatever was saved last time into safe window options: sizes below
 * the minimum are raised, and a position is only kept when the window's
 * title bar would land on a screen that is connected now (so a window last
 * shown on an unplugged monitor opens centred instead of off-screen).
 */
export function sanitizeWindowState(
  raw: unknown,
  workAreas: Rect[],
  min: Size,
  defaults: Size
): WindowState {
  const saved = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const width = isNumber(saved.width) ? Math.max(min.width, Math.round(saved.width)) : defaults.width
  const height = isNumber(saved.height) ? Math.max(min.height, Math.round(saved.height)) : defaults.height
  const state: WindowState = { width, height, maximized: saved.maximized === true }

  if (isNumber(saved.x) && isNumber(saved.y)) {
    const x = Math.round(saved.x)
    const y = Math.round(saved.y)
    const titleBarVisible = workAreas.some((area) => contains(area, x + width / 2, y + 18))
    if (titleBarVisible) {
      state.x = x
      state.y = y
    }
  }
  return state
}

import { expect, test } from 'vitest'
import { sanitizeWindowState } from '../src/windowState'

const MIN = { width: 850, height: 650 }
const DEFAULTS = { width: 850, height: 650 }
const PRIMARY = { x: 0, y: 0, width: 1920, height: 1040 }
const sanitize = (raw: unknown, workAreas = [PRIMARY]) =>
  sanitizeWindowState(raw, workAreas, MIN, DEFAULTS)

test('no saved state (first launch) gives the defaults, centred', () => {
  expect(sanitize(undefined)).toEqual({ width: 850, height: 650, maximized: false })
})

test('a broken save file gives the defaults', () => {
  expect(sanitize('nonsense')).toEqual({ width: 850, height: 650, maximized: false })
  expect(sanitize({ width: 'big', height: null })).toEqual({ width: 850, height: 650, maximized: false })
})

test('a saved size and position on a connected screen is restored', () => {
  expect(sanitize({ x: 100, y: 80, width: 1200, height: 800, maximized: false })).toEqual({
    x: 100,
    y: 80,
    width: 1200,
    height: 800,
    maximized: false
  })
})

test('a size below the minimum is raised to the minimum', () => {
  expect(sanitize({ x: 10, y: 10, width: 400, height: 300 })).toMatchObject({ width: 850, height: 650 })
})

test('a position on a monitor that is no longer connected is dropped, size kept', () => {
  expect(sanitize({ x: 2500, y: 100, width: 1000, height: 700 })).toEqual({
    width: 1000,
    height: 700,
    maximized: false
  })
})

test('a position on a second monitor is kept when that monitor is connected', () => {
  const second = { x: 1920, y: 0, width: 2560, height: 1400 }
  expect(sanitize({ x: 2500, y: 100, width: 1000, height: 700 }, [PRIMARY, second])).toMatchObject({
    x: 2500,
    y: 100
  })
})

test('the maximized flag is restored', () => {
  expect(sanitize({ x: 0, y: 0, width: 900, height: 700, maximized: true }).maximized).toBe(true)
})

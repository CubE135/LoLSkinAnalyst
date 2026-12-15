import { expect, test } from 'vitest'
import { isAllowedExternalUrl } from '../src/externalLinks'

test.each([
  'https://github.com/CubE135/LoL-SkinAnalyst',
  'https://github.com/CubE135/LoL-SkinAnalyst/issues'
])('allows %s', (url) => {
  expect(isAllowedExternalUrl(url)).toBe(true)
})

test.each([
  'https://github.com/CubE135/LoL-SkinAnalyst-evil',
  'https://github.com/CubE135/LoL-SkinAnalyst/../../other/repo',
  'https://github.com.evil.com/CubE135/LoL-SkinAnalyst',
  'https://github.com@evil.com/CubE135/LoL-SkinAnalyst',
  'http://github.com/CubE135/LoL-SkinAnalyst',
  'file:///C:/Windows/System32/calc.exe',
  'not a url',
  ''
])('rejects %s', (url) => {
  expect(isAllowedExternalUrl(url)).toBe(false)
})

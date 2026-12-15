import { expect, test } from 'vitest'
import { isAllowedExternalUrl } from '../src/externalLinks'

test.each([
  'https://github.com/CubE135/LoLSkinAnalyst',
  'https://github.com/CubE135/LoLSkinAnalyst/issues'
])('allows %s', (url) => {
  expect(isAllowedExternalUrl(url)).toBe(true)
})

test.each([
  'https://github.com/CubE135/LoLSkinAnalyst-evil',
  'https://github.com/CubE135/LoLSkinAnalyst/../../other/repo',
  'https://github.com.evil.com/CubE135/LoLSkinAnalyst',
  'https://github.com@evil.com/CubE135/LoLSkinAnalyst',
  'http://github.com/CubE135/LoLSkinAnalyst',
  'file:///C:/Windows/System32/calc.exe',
  'not a url',
  ''
])('rejects %s', (url) => {
  expect(isAllowedExternalUrl(url)).toBe(false)
})

import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  __resetDDragonCache,
  getChampionMapping,
  getLatestDDragonVersion
} from '../src/assets/ts/classes/utilities/DDragon'

beforeEach(() => __resetDDragonCache())
afterEach(() => vi.unstubAllGlobals())

test('version is fetched once for concurrent and later calls', async () => {
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ['16.24.1', '16.24.0'] })
  vi.stubGlobal('fetch', fetch)
  const [a, b] = await Promise.all([getLatestDDragonVersion(), getLatestDDragonVersion()])
  expect([a, b, await getLatestDDragonVersion()]).toEqual(['16.24.1', '16.24.1', '16.24.1'])
  expect(fetch).toHaveBeenCalledTimes(1)
})

test('mapping is cached per version', async () => {
  const fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: { Ahri: { id: 'Ahri', key: '103', name: 'Ahri' } } })
  })
  vi.stubGlobal('fetch', fetch)
  await getChampionMapping('1')
  await getChampionMapping('1')
  await getChampionMapping('2')
  expect(fetch).toHaveBeenCalledTimes(2)
})

test('a failed fetch is not cached', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce({ ok: false, status: 503 })
    .mockResolvedValueOnce({ ok: true, json: async () => ['16.24.1'] })
  vi.stubGlobal('fetch', fetch)
  await expect(getLatestDDragonVersion()).rejects.toThrow()
  await expect(getLatestDDragonVersion()).resolves.toBe('16.24.1')
})

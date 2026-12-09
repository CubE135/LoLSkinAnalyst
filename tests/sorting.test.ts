import { expect, test } from 'vitest'
import {
  compareChampions,
  defaultDirection,
  parseSortSetting,
  type SortSource
} from '../src/assets/ts/classes/utilities/sorting'

const c = (name: string, owned: number, total: number, shards = 0): SortSource => ({
  name,
  owned,
  total,
  shards
})
const order = (list: SortSource[], key: Parameters<typeof compareChampions>[2], direction = defaultDirection(key)) =>
  [...list].sort((a, b) => compareChampions(a, b, key, direction)).map((x) => x.name)

test('name sorts A–Z by default, Z–A when flipped, apostrophes included', () => {
  const list = [c('Zed', 1, 2), c('Kalista', 0, 3), c("Kai'Sa", 0, 3), c('ahri', 0, 1)]
  expect(order(list, 'name')).toEqual(['ahri', "Kai'Sa", 'Kalista', 'Zed'])
  expect(order(list, 'name', 'asc')).toEqual(['ahri', "Kai'Sa", 'Kalista', 'Zed'])
  expect(order(list, 'name', 'desc')).toEqual(['Zed', 'Kalista', "Kai'Sa", 'ahri'])
})

test('skins owned sorts most first; ties fall back to name A–Z', () => {
  expect(order([c('Lux', 3, 10), c('Ahri', 5, 12), c('Ashe', 3, 9)], 'owned')).toEqual(['Ahri', 'Ashe', 'Lux'])
})

test('flipping the direction keeps ties in name order', () => {
  expect(order([c('Lux', 3, 10), c('Ahri', 5, 12), c('Ashe', 3, 9)], 'owned', 'asc')).toEqual(['Ashe', 'Lux', 'Ahri'])
})

test('collection % sorts by owned share; champions without skins count as 0%', () => {
  expect(order([c('Lux', 7, 20), c('Ahri', 5, 10), c('Ambessa', 0, 0)], 'progress')).toEqual(['Ahri', 'Lux', 'Ambessa'])
})

test('skins missing, total skins and shards sort most first', () => {
  const list = [c('Lux', 7, 16, 2), c('Ahri', 5, 12, 0), c('Zoe', 0, 6, 1)]
  expect(order(list, 'missing')).toEqual(['Lux', 'Ahri', 'Zoe'])
  expect(order(list, 'total')).toEqual(['Lux', 'Ahri', 'Zoe'])
  expect(order(list, 'shards')).toEqual(['Lux', 'Zoe', 'Ahri'])
})

test('parseSortSetting restores a saved choice and ignores anything invalid', () => {
  expect(parseSortSetting('{"key":"owned","direction":"asc"}')).toEqual({ key: 'owned', direction: 'asc' })
  expect(parseSortSetting(null)).toEqual({ key: 'name', direction: 'asc' })
  expect(parseSortSetting('not json')).toEqual({ key: 'name', direction: 'asc' })
  expect(parseSortSetting('{"key":"price","direction":"up"}')).toEqual({ key: 'name', direction: 'asc' })
  expect(parseSortSetting('{"key":"shards"}')).toEqual({ key: 'shards', direction: 'desc' })
})

import { expect, test } from 'vitest'
import {
  getGroups,
  matchesChampion,
  type GroupSource
} from '../src/assets/ts/classes/utilities/filterGroups'
import type Skin from '../src/assets/ts/classes/models/Skin'
import type SkinShard from '../src/assets/ts/classes/models/SkinShard'

const series1 = (stonesOwned: number, stonesAvailable: number) =>
  ({
    sets: [{ name: 'Series 1', stonesOwned, stonesAvailable }]
  }) as StatStoneType

const base: GroupSource = {
  owned: false,
  skins: [{ owned: false } as Skin],
  skinShards: [],
  storeItems: [{ sale: null } as StoreCatalogType],
  statStone: undefined,
  roles: ['tank']
}

const state = (o: Partial<FilterState>): FilterState => ({
  filters: [],
  role: 'all',
  query: '',
  ...o
})

test('getGroups: owned champ with skins, shards, sale, missing eternals, two roles', () => {
  const g = getGroups({
    owned: true,
    skins: [{ owned: true } as Skin, { owned: false } as Skin],
    skinShards: [{} as SkinShard],
    storeItems: [{ sale: {} } as StoreCatalogType],
    statStone: series1(1, 3),
    roles: ['mage', 'Support']
  })
  expect(g).toEqual(
    expect.arrayContaining([
      'filter_owned',
      'filter_skins_owned',
      'filter_shards',
      'filter_sale',
      'filter_eternals_unowned',
      'role_mage',
      'role_support'
    ])
  )
  expect(g).not.toContain('filter_unowned')
  expect(g).not.toContain('filter_skins_unowned')
})

test('getGroups: unowned champ without skins, shards, sale or eternals data', () => {
  expect(getGroups(base).sort()).toEqual([
    'filter_skins_unowned',
    'filter_unowned',
    'role_tank'
  ])
})

test('getGroups: statStone without a Series 1 set does not throw', () => {
  const stone = {
    sets: [{ name: 'Series 2', stonesOwned: 0, stonesAvailable: 3 }]
  } as StatStoneType
  expect(getGroups({ ...base, statStone: stone })).not.toContain(
    'filter_eternals_unowned'
  )
})

test('getGroups: complete Series 1 adds no eternals group', () => {
  expect(getGroups({ ...base, statStone: series1(3, 3) })).not.toContain(
    'filter_eternals_unowned'
  )
})

test('matchesChampion: role, filters (AND) and search', () => {
  const groups = ['filter_owned', 'filter_shards', 'role_mage', 'role_support']
  expect(matchesChampion(groups, "Kai'Sa", state({ role: 'support' }))).toBe(true)
  expect(matchesChampion(groups, "Kai'Sa", state({ role: 'tank' }))).toBe(false)
  expect(
    matchesChampion(groups, "Kai'Sa", state({ filters: ['filter_owned', 'filter_shards'] }))
  ).toBe(true)
  expect(
    matchesChampion(groups, "Kai'Sa", state({ filters: ['filter_owned', 'filter_sale'] }))
  ).toBe(false)
  expect(matchesChampion(groups, "Kai'Sa", state({ query: "  KAI'S " }))).toBe(true)
  expect(matchesChampion(groups, 'Nunu & Willump', state({ query: '& wil' }))).toBe(true)
  expect(matchesChampion(groups, "Kai'Sa", state({ query: 'zed' }))).toBe(false)
})

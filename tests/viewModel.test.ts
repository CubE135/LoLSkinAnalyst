import { expect, test } from 'vitest'
import {
  buildStats,
  formatPct,
  formatPrice,
  partitionSkins,
  progressPct,
  stepIndex,
  type CountSource
} from '../src/assets/ts/classes/utilities/viewModel'
import Skin from '../src/assets/ts/classes/models/Skin'
import SkinShard from '../src/assets/ts/classes/models/SkinShard'

const makeSkin = (id: number, owned: boolean, storeItem?: Partial<StoreCatalogType>) =>
  new Skin(
    { id, name: `Skin ${id}`, tilePath: '', ownership: { owned }, skinType: '' } as unknown as SkinType,
    storeItem as StoreCatalogType
  )
const skin = (storeItem?: Partial<StoreCatalogType>) => makeSkin(1, false, storeItem)
const ownedSkin = (id: number) => makeSkin(id, true)
const unownedSkin = (id: number) => makeSkin(id, false)
const shard = (upgradeEssenceValue: number) =>
  new SkinShard({ upgradeEssenceValue } as unknown as LootType)
const price = (cost: number, currency: string, discount = 0) => ({ cost, currency, discount })

const zero: CountSource = {
  skinsOwnedCount: 0,
  skinsNotOwnedCount: 0,
  skinShardCount: 0,
  skinShardLegendaryCount: 0,
  championOwnedCount: 0,
  championNotOwnedCount: 0
}

test('progressPct / formatPct', () => {
  expect(progressPct(0, 0)).toBe(0)
  expect(progressPct(5, 2)).toBe(100)
  expect(formatPct(progressPct(198, 1450))).toBe('13.7%')
  expect(formatPct(100)).toBe('100%')
  expect(formatPct(0)).toBe('0%')
})

test('buildStats', () => {
  const s = buildStats({
    skinsOwnedCount: 198,
    skinsNotOwnedCount: 1252,
    skinShardCount: 42,
    skinShardLegendaryCount: 8,
    championOwnedCount: 162,
    championNotOwnedCount: 0
  })
  expect(s.skins).toMatchObject({ value: '198', total: '1,450', sub: '1,252 still to collect · 13.7%' })
  expect(s.shards).toMatchObject({ value: '42', total: null, sub: '8 legendary' })
  expect(s.champs).toMatchObject({ value: '162', total: '162', pct: 100, sub: 'Complete roster' })
  expect(
    buildStats({ ...zero, championOwnedCount: 160, championNotOwnedCount: 2 }).champs.sub
  ).toBe('2 not owned')
  expect(buildStats(zero).skins.sub).toBe('0 still to collect · 0%')
})

test('formatPrice', () => {
  expect(
    formatPrice(skin({ sale: { prices: [price(810, 'RP', 0.4)] } as StoreItemSaleType, prices: [price(1350, 'RP')] }))
  ).toEqual({ label: '810 RP', discountPct: 40 })
  expect(formatPrice(skin({ sale: null, prices: [price(1350, 'RP')] }))).toEqual({ label: '1350 RP', discountPct: null })
  expect(formatPrice(skin({ sale: null, prices: [price(6300, 'IP')] }))).toEqual({ label: '6300 BE', discountPct: null })
  expect(formatPrice(skin(undefined))).toEqual({ label: 'n/a', discountPct: null })
  expect(formatPrice(skin({ sale: null, prices: [] }))).toEqual({ label: 'n/a', discountPct: null })
  expect(formatPrice(shard(1050))).toEqual({ label: '1050 OE', discountPct: null })
})

test('partitionSkins keeps order', () => {
  const a = ownedSkin(1)
  const b = unownedSkin(2)
  const c = ownedSkin(3)
  const sh = shard(10)
  expect(partitionSkins({ skins: [a, b, c], skinShards: [sh] })).toEqual({
    owned: [a, c],
    notOwned: [b],
    shards: [sh]
  })
})

test('stepIndex wraps around in both directions', () => {
  expect(stepIndex(0, 1, 3)).toBe(1)
  expect(stepIndex(2, 1, 3)).toBe(0)
  expect(stepIndex(0, -1, 3)).toBe(2)
  expect(stepIndex(0, 1, 1)).toBe(0)
  expect(stepIndex(0, -1, 0)).toBe(0)
})

import Skin from '../models/Skin'
import SkinShard from '../models/SkinShard'
import type Champion from '../models/Champion'
import type CountUtility from './CountUtility'

export type CountSource = Pick<
  CountUtility,
  | 'skinsOwnedCount'
  | 'skinsNotOwnedCount'
  | 'skinShardCount'
  | 'skinShardLegendaryCount'
  | 'championOwnedCount'
  | 'championNotOwnedCount'
>

export type StatView = {
  value: string
  total: string | null
  pct: number
  sub: string
}

export type PanelTab = 'owned' | 'notOwned' | 'shards'

const num = (n: number) => n.toLocaleString('en-US')

/** Share of `part` in `total` as 0–100; 0 when there is nothing to count. */
export function progressPct(part: number, total: number): number {
  if (total <= 0) return 0
  return Math.min(100, Math.max(0, (part / total) * 100))
}

export function formatPct(pct: number): string {
  return `${Number(pct.toFixed(1))}%`
}

export function buildStats(c: CountSource): {
  skins: StatView
  shards: StatView
  champs: StatView
} {
  const skinTotal = c.skinsOwnedCount + c.skinsNotOwnedCount
  const skinPct = progressPct(c.skinsOwnedCount, skinTotal)
  const champTotal = c.championOwnedCount + c.championNotOwnedCount

  return {
    skins: {
      value: num(c.skinsOwnedCount),
      total: num(skinTotal),
      pct: skinPct,
      sub: `${num(c.skinsNotOwnedCount)} still to collect · ${formatPct(skinPct)}`
    },
    shards: {
      value: num(c.skinShardCount),
      total: null,
      pct: progressPct(c.skinShardLegendaryCount, c.skinShardCount),
      sub: `${num(c.skinShardLegendaryCount)} legendary`
    },
    champs: {
      value: num(c.championOwnedCount),
      total: num(champTotal),
      pct: progressPct(c.championOwnedCount, champTotal),
      sub:
        c.championNotOwnedCount === 0
          ? 'Complete roster'
          : `${num(c.championNotOwnedCount)} not owned`
    }
  }
}

const currencyLabel = (currency: string) => (currency === 'RP' ? 'RP' : 'BE')

/** Price text for a skin tile: sale price first, then the regular price. */
export function formatPrice(item: Skin | SkinShard): {
  label: string
  discountPct: number | null
} {
  if (item instanceof SkinShard) {
    return { label: `${item.upgradeEssenceValue} OE`, discountPct: null }
  }
  const sale = item.storeItem?.sale?.prices[0]
  if (sale?.cost) {
    return {
      label: `${sale.cost} ${currencyLabel(sale.currency)}`,
      discountPct: Math.round(sale.discount * 100)
    }
  }
  const regular = item.storeItem?.prices[0]
  if (regular?.cost) {
    return { label: `${regular.cost} ${currencyLabel(regular.currency)}`, discountPct: null }
  }
  return { label: 'n/a', discountPct: null }
}

export function partitionSkins(
  c: Pick<Champion, 'skins' | 'skinShards'>
): Record<PanelTab, Skin[] | SkinShard[]> {
  return {
    owned: c.skins.filter((skin) => skin.owned),
    notOwned: c.skins.filter((skin) => !skin.owned),
    shards: c.skinShards
  }
}

/** Moves `index` by `delta` within a list of `length` items, wrapping at both ends. */
export function stepIndex(index: number, delta: number, length: number): number {
  if (length <= 0) return 0
  return (((index + delta) % length) + length) % length
}

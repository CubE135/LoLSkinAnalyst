import { progressPct } from './viewModel'

export type SortKey = 'name' | 'owned' | 'progress' | 'missing' | 'total' | 'shards'
export type SortDirection = 'asc' | 'desc'
export type SortSetting = { key: SortKey; direction: SortDirection }
export type SortSource = { name: string; owned: number; total: number; shards: number }

const SORT_KEYS: SortKey[] = ['name', 'owned', 'progress', 'missing', 'total', 'shards']

const sortValue: Record<Exclude<SortKey, 'name'>, (c: SortSource) => number> = {
  owned: (c) => c.owned,
  progress: (c) => progressPct(c.owned, c.total),
  missing: (c) => c.total - c.owned,
  total: (c) => c.total,
  shards: (c) => c.shards
}

const byName = (a: SortSource, b: SortSource) =>
  a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })

/** Name reads naturally A–Z; every count reads naturally "most first". */
export function defaultDirection(key: SortKey): SortDirection {
  return key === 'name' ? 'asc' : 'desc'
}

/** Orders champions by `key`; ties always fall back to name A–Z. */
export function compareChampions(
  a: SortSource,
  b: SortSource,
  key: SortKey,
  direction: SortDirection
): number {
  const sign = direction === 'asc' ? 1 : -1
  if (key === 'name') return sign * byName(a, b)
  const diff = sortValue[key](a) - sortValue[key](b)
  return diff !== 0 ? sign * diff : byName(a, b)
}

/** Reads a stored sort choice; anything missing or invalid falls back to name A–Z. */
export function parseSortSetting(raw: string | null): SortSetting {
  let saved: Partial<SortSetting>
  try {
    saved = JSON.parse(raw ?? '{}') ?? {}
  } catch {
    saved = {}
  }
  const key = SORT_KEYS.includes(saved.key as SortKey) ? (saved.key as SortKey) : 'name'
  const direction =
    saved.direction === 'asc' || saved.direction === 'desc' ? saved.direction : defaultDirection(key)
  return { key, direction: key === saved.key ? direction : defaultDirection(key) }
}

import type Champion from '../models/Champion'

export type GroupSource = Pick<
  Champion,
  'owned' | 'skins' | 'skinShards' | 'storeItems' | 'statStone' | 'roles'
>

/**
 * Filter groups a champion belongs to: the `filter_*` keys the toolbar chips
 * use, plus one `role_<role>` entry per role.
 */
export function getGroups(c: GroupSource): string[] {
  const groups: string[] = []
  const hasSkins = c.skins.some((skin) => skin.owned)

  groups.push(c.owned ? 'filter_owned' : 'filter_unowned')
  groups.push(hasSkins ? 'filter_skins_owned' : 'filter_skins_unowned')
  if (c.skinShards.length > 0) groups.push('filter_shards')
  if (c.storeItems.some((item) => item.sale !== null)) groups.push('filter_sale')

  const series1 = c.statStone?.sets.find((set) => set.name === 'Series 1')
  if (series1 && series1.stonesOwned !== series1.stonesAvailable) {
    groups.push('filter_eternals_unowned')
  }

  c.roles.forEach((role) => groups.push(`role_${role.toLowerCase()}`))
  return groups
}

export function matchesChampion(
  groups: string[],
  name: string,
  state: FilterState
): boolean {
  if (!state.filters.every((filter) => groups.includes(filter))) return false
  if (state.role !== 'all' && !groups.includes(`role_${state.role}`)) return false
  const query = state.query.trim().toLowerCase()
  return query === '' || name.toLowerCase().includes(query)
}

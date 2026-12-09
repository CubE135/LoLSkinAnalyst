import Shuffle from 'shufflejs'
import { matchesChampion } from './filterGroups'
import { compareChampions, type SortSetting, type SortSource } from './sorting'

type ShuffleItemLike = { element: HTMLElement }

const sortSource = (element: HTMLElement): SortSource => ({
  name: element.dataset.name ?? '',
  owned: Number(element.dataset.owned ?? 0),
  total: Number(element.dataset.total ?? 0),
  shards: Number(element.dataset.shards ?? 0)
})

export default class FilterUtility {
  shuffleInstance: Shuffle

  constructor() {
    this.shuffleInstance = new Shuffle(document.getElementById('champion-grid'), {
      itemSelector: '.filter-grid-item',
      sizer: '.filter-grid-sizer',
      speed: 200
    })
  }

  /** Applies the toolbar state and sort order to the grid; returns how many champions are visible. */
  filter(state: FilterState, sort: SortSetting): number {
    this.shuffleInstance.filter(
      (element: HTMLElement) =>
        matchesChampion(
          JSON.parse(element.dataset.groups ?? '[]'),
          element.dataset.name ?? '',
          state
        ),
      {
        compare: (a: ShuffleItemLike, b: ShuffleItemLike) =>
          compareChampions(sortSource(a.element), sortSource(b.element), sort.key, sort.direction)
      }
    )
    const visible = this.shuffleInstance.visibleItems
    document.getElementById('champion-count').textContent = `${visible}`
    document.getElementById('grid-empty').hidden = visible > 0
    return visible
  }
}

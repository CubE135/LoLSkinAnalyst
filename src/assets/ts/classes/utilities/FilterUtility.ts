import Shuffle from 'shufflejs'
import { matchesChampion } from './filterGroups'

export default class FilterUtility {
  shuffleInstance: Shuffle

  constructor() {
    this.shuffleInstance = new Shuffle(document.getElementById('champion-grid'), {
      itemSelector: '.filter-grid-item',
      sizer: '.filter-grid-sizer',
      speed: 200
    })
  }

  /** Applies the toolbar state to the grid and returns how many champions are visible. */
  filter(state: FilterState): number {
    this.shuffleInstance.filter((element: HTMLElement) =>
      matchesChampion(
        JSON.parse(element.dataset.groups ?? '[]'),
        element.dataset.name ?? '',
        state
      )
    )
    const visible = this.shuffleInstance.visibleItems
    document.getElementById('champion-count').textContent = `${visible}`
    document.getElementById('grid-empty').hidden = visible > 0
    return visible
  }
}

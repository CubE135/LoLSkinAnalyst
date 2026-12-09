import { $ } from 'jquery'
import Shuffle from 'shufflejs'
import Champion from '../models/Champion'
import { getGroups } from './filterGroups'

export default class FilterUtility {
  shuffleInstance

  constructor() {
    this.shuffleInstance = new Shuffle($('.filter-grid')[0], {
      itemSelector: '.filter-grid-item',
      filterMode: Shuffle.FilterMode.ALL
    })
    this.shuffleInstance.filter(Shuffle.ALL_ITEMS)
  }

  static getGroups(champion: Champion) {
    return JSON.stringify(getGroups(champion))
  }

  filter(filters: FiltersType, search = false) {
    const activeFilters = Object.entries(filters)
      .filter(([key, value]) => value === true)
      .map(([key]) => key)

    this.shuffleInstance.filter(function (element, _) {
      let groups = $(element).data('groups')
      let hasGroups = activeFilters.every((filter) => groups.includes(filter))

      if (search) {
        let championTitle = $(element).find('img').data('title').toLowerCase()
        return championTitle.indexOf(search) !== -1 && hasGroups
      } else {
        return hasGroups
      }
    })
    $('#champion_count').html('(' + this.shuffleInstance.visibleItems + ')')
  }
}

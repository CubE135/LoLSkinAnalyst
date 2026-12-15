import { $ } from 'jquery'
import FilterUtility from '../utilities/FilterUtility'
import Champion from '../models/Champion'
import CountUtility from './CountUtility'
import {
  buildStats,
  formatPrice,
  partitionSkins,
  stepIndex,
  type PanelTab
} from './viewModel'
import { icons } from '../../icons'
import {
  defaultDirection,
  parseSortSetting,
  type SortKey,
  type SortSetting
} from './sorting'

const SORT_STORAGE_KEY = 'champion-sort'
import ApiClient from '../clients/ApiClient'
import Skin from '../models/Skin'
import SkinShard from '../models/SkinShard'
import { getChampionSkinSplashUrlFromId } from './DDragon'

export default class DOMUtility {
  championList: Champion[]
  counter: CountUtility
  lcuClient: ApiClient

  panelChampion: Champion | null = null
  panelToken = 0
  panelItems: { name: string; price: string; splash: string | null }[] = []
  lightboxIndex: number | null = null

  constructor(
    championList: Champion[],
    counter: CountUtility,
    lcuClient: ApiClient
  ) {
    this.championList = championList
    this.counter = counter
    this.lcuClient = lcuClient

    this.initPanel()
  }

  renderCounts() {
    const stats = buildStats(this.counter)
    ;(['skins', 'shards', 'champs'] as const).forEach((key) => {
      const stat = stats[key]
      const card = $(`[data-stat="${key}"]`)
      card.find('.stat-value').text(stat.value)
      card.find('.stat-total').text(stat.total === null ? '' : `/ ${stat.total}`)
      card.find('.bar > span').css('width', `${stat.pct}%`)
      card.find('.stat-sub').text(stat.sub)
    })
  }

  renderChampionList() {
    $('#champion-grid .filter-grid-item').remove()
    this.championList.forEach((champion) => {
      champion.render(this)
    })
    $('#grid-loading').remove()
    $('#champion-count').text(this.championList.length.toString())
  }

  /** CSS colour for an LCU role ("mage", "Support", ...). */
  static roleColor(role: string): string {
    const known = ['assassin', 'fighter', 'mage', 'marksman', 'support', 'tank']
    const key = (role ?? '').toLowerCase()
    return known.includes(key) ? `var(--role-${key})` : 'var(--muted)'
  }

  static renderIcons() {
    document.querySelectorAll<HTMLElement>('[data-icon]').forEach((element) => {
      const name = element.dataset.icon as keyof typeof icons
      if (icons[name]) element.outerHTML = icons[name]
    })
  }

  static renderConnectionError() {
    document.getElementById('error-screen').hidden = false
  }

  static handleEvents() {
    DOMUtility.renderIcons()
    $(document).on('click', '#retry', () => {
      location.reload()
    })
    $(document).on('click', '.quit', () => {
      window.close()
    })
    $(document).on('click', '.minimize', () => {
      window.electronAPI.minimize()
    })
  }

  handleFilters() {
    const filterUtility = new FilterUtility()
    const state: FilterState = { filters: [], role: 'all', query: '' }
    let sort = parseSortSetting(localStorage.getItem(SORT_STORAGE_KEY))
    const apply = () => filterUtility.filter(state, sort)

    const showSort = () => {
      $('#sort-key').val(sort.key)
      const label = sort.direction === 'asc' ? 'Sort ascending' : 'Sort descending'
      $('#sort-direction')
        .attr({ 'aria-label': label, title: label })
        .html(icons[sort.direction === 'asc' ? 'arrowUp' : 'arrowDown'])
    }
    const setSort = (next: SortSetting) => {
      sort = next
      localStorage.setItem(SORT_STORAGE_KEY, JSON.stringify(sort))
      showSort()
      apply()
    }
    showSort()
    $('#sort-key').on('change', (e) => {
      const key = (e.currentTarget as HTMLSelectElement).value as SortKey
      setSort({ key, direction: defaultDirection(key) })
    })
    $('#sort-direction').on('click', () => {
      setSort({ ...sort, direction: sort.direction === 'asc' ? 'desc' : 'asc' })
    })

    $(document).on('click', '.chip[data-filter]', (e) => {
      const chip = e.currentTarget as HTMLElement
      const key = chip.dataset.filter as FilterKeyType
      const active = !state.filters.includes(key)
      state.filters = active
        ? [...state.filters, key]
        : state.filters.filter((filter) => filter !== key)
      chip.setAttribute('aria-pressed', String(active))
      apply()
    })
    $(document).on('click', '.role-tab[data-role]', (e) => {
      const tab = e.currentTarget as HTMLElement
      state.role = tab.dataset.role as RoleKey
      $('.role-tab').attr('aria-pressed', 'false')
      tab.setAttribute('aria-pressed', 'true')
      apply()
    })
    $(document).on('input', '#search', (e) => {
      state.query = (e.currentTarget as HTMLInputElement).value
      apply()
    })
    apply()
  }

  initPanel() {
    $('#panel-scrim, #panel-close').on('click', () => this.closePanel())
    $('#panel .panel-tab').on('click', (e) => {
      const tab = (e.currentTarget as HTMLElement).dataset.tab as PanelTab
      if (this.panelChampion) this.openPanel(this.panelChampion, tab)
    })
    $('#lightbox .lightbox-close').on('click', () => this.closeLightbox())
    $('#lightbox .lightbox-nav').on('click', (e) => {
      this.stepLightbox(Number((e.currentTarget as HTMLElement).dataset.step))
    })
    $('#lightbox').on('click', (e) => {
      // A click on the dimmed background (not the image or a button) closes it.
      if (e.target === e.currentTarget || e.target.classList.contains('lightbox-figure')) {
        this.closeLightbox()
      }
    })
  }

  /** Shows the skins panel for a champion, or switches it to another tab. */
  openPanel(champion: Champion, tab: PanelTab = 'owned') {
    const token = ++this.panelToken
    this.panelChampion = champion
    const parts = partitionSkins(champion)
    const ownedCount = parts.owned.length
    const role = champion.role ?? ''

    $('#panel').attr('style', `--role-color: ${DOMUtility.roleColor(role)}`)
    $('#panel-icon').attr('src', champion.imageData)
    $('#panel-title').text(champion.name)
    $('#panel-meta').text(
      `${role.charAt(0).toUpperCase()}${role.slice(1)} · ${ownedCount} of ${champion.skins.length} skins owned`
    )

    const labels: Record<PanelTab, string> = {
      owned: 'Owned',
      notOwned: 'Not owned',
      shards: 'Shards'
    }
    $('#panel .panel-tab').each((_, element) => {
      const key = element.dataset.tab as PanelTab
      element.textContent = `${labels[key]} ${parts[key].length}`
      element.setAttribute('aria-pressed', String(key === tab))
    })

    const items: (Skin | SkinShard)[] = parts[tab]
    const tiles = $('#panel-tiles').empty()
    $('#panel-empty').prop('hidden', items.length > 0)
    this.closeLightbox()
    this.panelItems = items.map((item) => ({
      name: item.name,
      price: tab === 'owned' ? 'Owned' : formatPrice(item).label,
      splash: null as string | null
    }))

    items.forEach((item, index) => {
      const price = formatPrice(item)
      const art = $('<div class="tile-art"></div>').append(
        // A missing splash falls back to the tinted placeholder.
        $('<img alt="" draggable="false">').on('error', (e) =>
          e.currentTarget.removeAttribute('src')
        )
      )
      if (tab !== 'owned' && price.discountPct) {
        art.append($('<span class="discount"></span>').text(`−${price.discountPct} %`))
      }
      tiles.append(
        $('<button type="button" class="tile"></button>')
          .attr('style', `--role-color: ${DOMUtility.roleColor(role)}`)
          .attr('aria-label', `View ${item.name}`)
          .on('click', () => this.openLightbox(index))
          .append(
            art,
            $('<span class="tile-caption"></span>').append(
              $('<span class="tile-name"></span>').text(item.name),
              $('<span class="tile-price"></span>').text(
                tab === 'owned' ? 'Owned' : price.label
              )
            )
          )
      )
      getChampionSkinSplashUrlFromId(champion.id, item.id % 1000)
        .then((url) => {
          // Drop results from an earlier render (another champion or tab).
          if (token !== this.panelToken) return
          art.find('img').attr('src', url)
          this.panelItems[index].splash = url
          if (this.lightboxIndex === index) this.showLightboxItem()
        })
        .catch(() => {
          /* keep the tinted placeholder */
        })
    })

    if (!$('#panel').hasClass('open')) {
      $('#panel, #panel-scrim').addClass('open')
      $('#panel').attr('aria-hidden', 'false')
      document.addEventListener('keydown', this.onPanelKeydown)
      // preventScroll: the panel is still off-screen here; scrolling it into view
      // would shift the whole page sideways during the slide-in.
      document.getElementById('panel-close').focus({ preventScroll: true })
    }
  }

  openLightbox(index: number) {
    this.lightboxIndex = index
    $('#lightbox')
      .attr('style', $('#panel').attr('style') ?? '')
      .prop('hidden', false)
    $('#lightbox .lightbox-nav').prop('hidden', this.panelItems.length < 2)
    this.showLightboxItem()
    $('#lightbox .lightbox-close').get(0).focus({ preventScroll: true })
  }

  showLightboxItem() {
    const item = this.panelItems[this.lightboxIndex]
    if (!item) return
    const image = $('#lightbox-image')
    if (item.splash) image.attr('src', item.splash)
    else image.removeAttr('src')
    image.attr('alt', item.name)
    $('#lightbox-name').text(item.name)
    $('#lightbox-price').text(item.price)
  }

  stepLightbox(delta: number) {
    if (this.lightboxIndex === null) return
    this.lightboxIndex = stepIndex(this.lightboxIndex, delta, this.panelItems.length)
    this.showLightboxItem()
  }

  closeLightbox() {
    if (this.lightboxIndex === null) return
    const index = this.lightboxIndex
    this.lightboxIndex = null
    $('#lightbox').prop('hidden', true)
    $('#panel-tiles .tile').get(index)?.focus({ preventScroll: true })
  }

  closePanel() {
    this.closeLightbox()
    this.panelToken++
    this.panelChampion = null
    $('#panel, #panel-scrim').removeClass('open')
    $('#panel').attr('aria-hidden', 'true')
    document.removeEventListener('keydown', this.onPanelKeydown)
  }

  onPanelKeydown = (e: KeyboardEvent) => {
    // The About dialog is on top and handles its own keys.
    if (document.querySelector('dialog[open]')) return
    if (this.lightboxIndex !== null) {
      if (e.key === 'Escape') this.closeLightbox()
      if (e.key === 'ArrowLeft') this.stepLightbox(-1)
      if (e.key === 'ArrowRight') this.stepLightbox(1)
      return
    }
    if (e.key === 'Escape') this.closePanel()
  }
}

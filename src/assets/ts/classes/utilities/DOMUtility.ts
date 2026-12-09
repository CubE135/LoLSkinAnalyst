import { $ } from 'jquery'
import FilterUtility from '../utilities/FilterUtility'
import Champion from '../models/Champion'
import CountUtility from './CountUtility'
import { buildStats, formatPrice, partitionSkins, type PanelTab } from './viewModel'
import { icons } from '../../icons'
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
    const apply = () => filterUtility.filter(state)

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

    items.forEach((item) => {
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
        $('<figure class="tile"></figure>')
          .attr('style', `--role-color: ${DOMUtility.roleColor(role)}`)
          .append(
            art,
            $('<figcaption></figcaption>').append(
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
          if (token === this.panelToken) art.find('img').attr('src', url)
        })
        .catch(() => {
          /* keep the tinted placeholder */
        })
    })

    if (!$('#panel').hasClass('open')) {
      $('#panel, #panel-scrim').addClass('open')
      $('#panel').attr('aria-hidden', 'false')
      document.addEventListener('keydown', this.onPanelKeydown)
      document.getElementById('panel-close').focus()
    }
  }

  closePanel() {
    this.panelToken++
    this.panelChampion = null
    $('#panel, #panel-scrim').removeClass('open')
    $('#panel').attr('aria-hidden', 'true')
    document.removeEventListener('keydown', this.onPanelKeydown)
  }

  onPanelKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') this.closePanel()
  }
}

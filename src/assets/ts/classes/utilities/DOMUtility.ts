import { $ } from 'jquery'
import FilterUtility from '../utilities/FilterUtility'
import tippy from 'tippy.js'
import * as bootstrap from 'bootstrap'
import Champion from '../models/Champion'
import CountUtility from './CountUtility'
import { buildStats } from './viewModel'
import { icons } from '../../icons'
import ApiClient from '../clients/ApiClient'
import Skin from '../models/Skin'
import SkinShard from '../models/SkinShard'
import { getChampionSkinSplashUrlFromId } from './DDragon'

export default class DOMUtility {
  championList: Champion[]
  counter: CountUtility
  lcuClient: ApiClient

  modal: BootstrapModalType

  constructor(
    championList: Champion[],
    counter: CountUtility,
    lcuClient: ApiClient
  ) {
    this.championList = championList
    this.counter = counter
    this.lcuClient = lcuClient

    this.initModal()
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

  handleTooltips(classes: string) {
    tippy(classes, {
      theme: 'custom',
      content: (reference) => reference.getAttribute('data-title')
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

  initModal() {
    const modalElement = document.getElementById('modal')!
    let modal = new bootstrap.Modal(document.getElementById('modal'), {
      backdrop: true
    })
    this.modal = {
      object: modal,
      element: $(modalElement),
      title: $(modalElement).find('.modal-title'),
      body: $(modalElement).find('.modal-body'),
      body_row: $(modalElement).find('.modal-body .row')
    }
  }

  openModal(type: string, champion: Champion) {
    this.modal.body_row.empty()
    if (type === 'showOwnedSkins') {
      this.renderImageTiles(champion, champion.getSkins(true))
      this.modal.title.text('Owned Skins')
    } else if (type === 'showNotOwnedSkins') {
      this.renderImageTiles(champion, champion.getSkins(false))
      this.modal.title.text('Not owned Skins')
    } else if (type === 'showSkinShards') {
      this.renderImageTiles(champion, champion.skinShards)
      this.modal.title.text('Owned Skin Shards')
    }
    this.modal.object.show()
  }

  async renderImageTiles(champion: Champion, skins: Skin[] | SkinShard[]) {
    if (skins.length === 0) {
      this.modal.body_row.append(`
                <div class="col-12 text-center">
                    Nothing found..
                </div>
            `)
      return
    }

    const skinSplashArtUrls: string[] = []
    for (const skin of skins) {
      const skinId = Number(
        skin.id.toString().replace(champion.id.toString(), '')
      )

      const splashArtUrl = await getChampionSkinSplashUrlFromId(
        champion.id,
        skinId
      )
      skinSplashArtUrls[skin.id] = splashArtUrl
    }

    skins.forEach((skin, key) => {
      let priceData = this.calcSkinPrice(skin)

      const discountHtml = priceData.discount
        ? `<span class="discount">-${100 - priceData.discount} %</span>`
        : ''

      const priceHtml = `<span class="price">
      ${priceData.price >= 0 ? priceData.price : 'n/a'}
      <img src="${priceData.icon}" style="width:16px;">
      </span>`

      const skinTileHtml = `
      <div class="col-3 skinImageTile" data-title="${skin.name}">
      <img src="${skinSplashArtUrls[skin.id]}" alt="${skin.name} Image" draggable="false" />
      ${priceHtml}
      ${discountHtml}
      </div>
      `

      this.modal.body_row.append(skinTileHtml)
    })
    this.handleTooltips('.skinImageTile')
  }

  calcSkinPrice(skin: SkinShard | Skin) {
    let price: number
    let isDiscount: boolean
    let discount: number
    let currency: string
    let icon: string
    if (skin instanceof Skin) {
      price = skin.storeItem?.sale?.prices[0]?.cost
      discount = null
      if (price) {
        currency = skin.storeItem?.sale?.prices[0].currency
        discount =
          100 - Math.round(skin.storeItem?.sale?.prices[0].discount * 100)
      } else {
        price = skin.storeItem?.prices[0]?.cost
        if (price) {
          currency = skin.storeItem?.prices[0].currency
        } else {
          price = -1
        }
      }
    } else if (skin instanceof SkinShard) {
      currency = 'OE'
      price = skin.upgradeEssenceValue
      isDiscount = false
    } else {
      price = -1
      isDiscount = false
    }
    if (currency === 'RP') {
      icon =
        'https://wiki.leagueoflegends.com/en-us/images/thumb/RP_icon.png/20px-RP_icon.png'
    } else if (currency === 'OE') {
      icon =
        'https://wiki.leagueoflegends.com/en-us/images/thumb/OE_icon.png/20px-OE_icon.png'
    } else {
      icon =
        'https://wiki.leagueoflegends.com/en-us/images/thumb/BE_icon.png/20px-BE_icon.png'
    }
    return { price, discount, currency, icon }
  }
}

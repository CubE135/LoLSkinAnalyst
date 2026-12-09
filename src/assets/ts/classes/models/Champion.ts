import { $ } from 'jquery'
import Skin from './Skin'
import { getGroups } from '../utilities/filterGroups'
import { progressPct } from '../utilities/viewModel'
import SkinShard from './SkinShard'
import DOMUtility from '../utilities/DOMUtility'

export default class Champion {
  id: number
  name: string
  img: string
  imageData
  owned: boolean
  purchaseDate: number
  title: string
  role: string
  roles: string[]
  skins: Skin[]
  skinShards: SkinShard[]
  storeItems: StoreCatalogType[]
  statStone: StatStoneType

  element: JQuery<HTMLElement>
  domUtility: DOMUtility

  constructor(
    championData: ChampionType,
    imageData: string,
    storeItems: StoreCatalogType[],
    statStone: StatStoneType
  ) {
    this.id = championData.id
    this.name = championData.name
    this.img = championData.squarePortraitPath
    this.imageData = imageData
    this.owned = championData.ownership.owned
    this.purchaseDate = championData.purchased
    this.title = championData.title
    this.roles = championData.roles
    this.role = championData.roles[0]
    this.storeItems = storeItems
    this.statStone = statStone

    this.skins = []
    this.initSkinData(championData.skins)
  }

  initSkinData(skinsData: SkinType[]) {
    skinsData.forEach((skinData) => {
      if (skinData.isBase) return
      const storeItem = this.storeItems.find((item) => {
        return item.itemId === skinData.id
      })
      this.skins.push(new Skin(skinData, storeItem))
    })
  }

  addSkinShards(skinShards: SkinShard[]) {
    this.skinShards = skinShards
  }

  getSkins(owned: boolean) {
    let skins: Skin[] = []
    this.skins.forEach((skin) => {
      if (owned) {
        if (skin.owned) skins.push(skin)
      } else {
        if (!skin.owned) skins.push(skin)
      }
    })
    return skins
  }

  render(domUtility: DOMUtility) {
    this.domUtility = domUtility
    const groups = getGroups(this)
    const ownedSkins = this.getSkins(true).length
    const shardCount = this.skinShards.length

    const badges = $('<div class="badges"></div>')
    if (shardCount > 0) {
      badges.append(
        $('<span class="badge shard"></span>').text(
          `${shardCount} ${shardCount === 1 ? 'shard' : 'shards'}`
        )
      )
    }
    if (groups.includes('filter_sale')) {
      badges.append($('<span class="badge sale">Sale</span>'))
    }
    if (!this.owned) {
      badges.append($('<span class="badge not-owned">Not owned</span>'))
    }

    const card = $('<button type="button" class="champ-card"></button>')
      .attr('data-champion-id', this.id)
      .attr('style', `--role-color: ${DOMUtility.roleColor(this.role)}`)
      .append(
        $('<img class="champ-icon" draggable="false" alt="">').attr('src', this.imageData),
        $('<span class="champ-name"></span>').text(this.name),
        $('<span class="champ-skins"></span>').text(
          `${ownedSkins} / ${this.skins.length} skins`
        ),
        $('<span class="bar"><span></span></span>'),
        badges
      )
    card
      .find('.bar > span')
      .css('width', `${progressPct(ownedSkins, this.skins.length)}%`)
    card.on('click', () => {
      this.domUtility.openPanel(this)
    })

    this.element = $('<div class="filter-grid-item"></div>')
      .attr('data-groups', JSON.stringify(groups))
      .attr('data-name', this.name)
      .attr('data-owned', ownedSkins)
      .attr('data-total', this.skins.length)
      .attr('data-shards', shardCount)
      .append(card)
    this.element.data('champion', this)
    $('#champion-grid').append(this.element)
  }
}

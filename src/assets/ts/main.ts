import ApiClient from './classes/clients/ApiClient'
import CmdClient from './classes/clients/CmdClient'
import DOMUtility from './classes/utilities/DOMUtility'
import CountUtility from './classes/utilities/CountUtility'
import ChampionList from './classes/models/ChampionList'
import LootList from './classes/models/LootList'

// Icons and window buttons must work before the (slow) League client lookup returns.
DOMUtility.handleEvents()

const cmdClient = new CmdClient()
cmdClient.getLCUPortAndPassword(async function (
  port: number,
  password: string
) {
  if (!port || !password) {
    DOMUtility.renderConnectionError()
    return
  }
  const lcuClient = new ApiClient(port, password)

  try {
    const { summonerId } = await lcuClient.getCurrentSummoner()
    const championsData = await lcuClient.getChampions(summonerId)
    const lootData = await lcuClient.getLoot()
    const storeCatalog = await lcuClient.getStoreCatalog()
    const statStones = await lcuClient.getStatstones()
    const imageData = await lcuClient.fetchChampionImages(championsData)

    const championList = new ChampionList(
      championsData,
      imageData,
      storeCatalog,
      statStones
    ).sortList()
    const lootList = new LootList(lootData).getList()
    const counter = new CountUtility(championList.getList(), lootList)
    const domUtility = new DOMUtility(championList.getList(), counter, lcuClient)

    championList.attachLoot(lootList)
    domUtility.renderCounts()
    domUtility.renderChampionList()
    domUtility.handleFilters()
  } catch (error) {
    // The client is running but not ready (e.g. login screen), or a lookup failed.
    console.error('Failed to load data from the League client:', error)
    DOMUtility.renderConnectionError()
  }
})

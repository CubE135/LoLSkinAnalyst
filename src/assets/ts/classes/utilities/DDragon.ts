type ChampionData = {
  id: string // e.g. "Janna"
  key: string // numeric string, e.g. "40"
  name: string // e.g. "Janna"
  [k: string]: any // any extra fields
}

type ChampionJson = {
  data: Record<string, ChampionData>
}

// In-flight and settled lookups, shared by every caller. A failed lookup is
// evicted so the next call retries.
let versionCache: Promise<string> | null = null
const mappingCache = new Map<string, Promise<Record<string, ChampionData>>>()

/** Clears the lookup caches. Only for tests. */
export function __resetDDragonCache(): void {
  versionCache = null
  mappingCache.clear()
}

/**
 * Fetches the latest Data Dragon version (cached)
 */
export function getLatestDDragonVersion(): Promise<string> {
  if (!versionCache) {
    versionCache = (async () => {
      const response = await fetch(
        'https://ddragon.leagueoflegends.com/api/versions.json'
      )
      if (!response.ok)
        throw new Error(`Failed to fetch DDragon versions: ${response.status}`)
      const versions: string[] = await response.json()
      return versions[0] // first entry is latest
    })()
    versionCache.catch(() => {
      versionCache = null
    })
  }
  return versionCache
}

/**
 * Fetches the champion mapping JSON for a given version (cached per version)
 */
export function getChampionMapping(
  version: string
): Promise<Record<string, ChampionData>> {
  let mapping = mappingCache.get(version)
  if (!mapping) {
    mapping = (async () => {
      const res = await fetch(
        `https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/champion.json`
      )
      if (!res.ok) throw new Error(`Failed to fetch champion JSON: ${res.status}`)
      const data: ChampionJson = await res.json()
      return data.data
    })()
    mappingCache.set(version, mapping)
    mapping.catch(() => {
      mappingCache.delete(version)
    })
  }
  return mapping
}

/**
 * Get the Data Dragon champion icon URL from a numeric champion ID
 * @param championId - numeric champion ID (from LCU or API)
 */
export async function getChampionIconUrlFromId(
  championId: number
): Promise<string> {
  const version = await getLatestDDragonVersion()
  const mapping = await getChampionMapping(version)

  // Find the champion by numeric ID
  const champion = Object.values(mapping).find(
    (c) => Number(c.key) === championId
  )

  if (!champion) throw new Error(`Champion with ID ${championId} not found`)

  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${champion.id}.png`
}

/**
 * Get the Data Dragon champion skin splash URL from a numeric champion ID
 * @param championId - numeric champion ID (from LCU or API)
 */
export async function getChampionSkinSplashUrlFromId(
  championId: number,
  skinNum: number
): Promise<string> {
  const version = await getLatestDDragonVersion()
  const mapping = await getChampionMapping(version)

  // Find the champion by numeric ID
  const champion = Object.values(mapping).find(
    (c) => Number(c.key) === championId
  )

  if (!champion) throw new Error(`Champion with ID ${championId} not found`)

  return `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${champion.id}_${skinNum}.jpg`
}

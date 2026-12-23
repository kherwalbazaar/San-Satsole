import { collection, getDocs } from 'firebase/firestore'
import { db } from './firebase'
import { CACHE_KEYS, computeVillageStats, fetchWithLocalCache, readLocalCache, writeLocalCache } from './localCache'

export async function fetchVillageStats() {
  const stats = await fetchWithLocalCache(
    CACHE_KEYS.stats,
    async () => {
      const snap = await getDocs(collection(db, 'families'))
      const families = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      writeLocalCache(CACHE_KEYS.families, families)
      return computeVillageStats(families)
    },
    {
      emptyFallback: computeVillageStats(readLocalCache(CACHE_KEYS.families, [])),
    }
  )
  if (stats && stats.voters === undefined) {
    const cachedFamilies = readLocalCache(CACHE_KEYS.families, null)
    if (Array.isArray(cachedFamilies)) {
      const recomputed = computeVillageStats(cachedFamilies)
      writeLocalCache(CACHE_KEYS.stats, recomputed)
      return recomputed
    }
  }
  return stats
}

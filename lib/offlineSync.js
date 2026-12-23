import { fetchAllFamilies } from './families'
import { fetchAllLeaders } from './leaders'
import { isBrowserOffline } from './localCache'
import { fetchNotifications } from './notifications'

let inflightSync = null

/**
 * Fetches all village collections from Firestore once online so every record
 * (families, members, stats, leaders, notifications) is cached in localStorage
 * for immediate offline viewing.
 */
export function syncAllDataToLocalStorage() {
  if (typeof window === 'undefined' || isBrowserOffline()) return Promise.resolve()
  if (inflightSync) return inflightSync

  inflightSync = Promise.allSettled([
    fetchAllFamilies(),
    fetchAllLeaders(),
    fetchNotifications(),
  ]).finally(() => {
    inflightSync = null
  })

  return inflightSync
}

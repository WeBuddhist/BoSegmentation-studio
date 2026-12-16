/** Saved session: the one current Document's Studio snapshot in browser storage. */
import { restoreStudio, type Studio } from '../studio'

export const SESSION_KEY = 'bosegmentation-studio:session'

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function defaultStore(): Store | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

/** Save `studio` (replacing any earlier Document). Never throws: a full or blocked store is ignored. */
export function saveSession(studio: Studio, store: Store | null = defaultStore()): void {
  try {
    store?.setItem(SESSION_KEY, JSON.stringify(studio.snapshot()))
  } catch {
    /* storage full or unavailable: work continues unsaved */
  }
}

/** The saved Studio, or null when nothing is saved or the data is corrupt. */
export function loadSession(store: Store | null = defaultStore()): Studio | null {
  try {
    const raw = store?.getItem(SESSION_KEY)
    return raw ? restoreStudio(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

/** Saved session: the one current Document's Studio snapshot in browser storage. */
import { restoreStudio, type Studio } from '../studio'

export const SESSION_KEY = 'bosegmentation-studio:session'
export const PLACE_KEY = 'bosegmentation-studio:place'

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function defaultStore(): Store | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

/** Save `studio` (replacing any earlier Document). Never throws; returns false when it could not be saved. */
export function saveSession(studio: Studio, store: Store | null = defaultStore()): boolean {
  if (!store) return false
  try {
    store.setItem(SESSION_KEY, JSON.stringify(studio.snapshot()))
    return true
  } catch {
    return false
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

/** Where the reviewer is in the app, so a reload (or an idle tab the browser unloaded) returns there. */
export interface Place {
  page: 'home' | 'studio'
  cursor: { segment: number; offset: number } | null
  /** First Segment in view. */
  top: number
}

/** Save `place`. Never throws: losing it only costs the reviewer their scroll position. */
export function savePlace(place: Place, store: Store | null = defaultStore()): void {
  try {
    store?.setItem(PLACE_KEY, JSON.stringify(place))
  } catch {
    // Storage is full or blocked; a failed Document save is already reported.
  }
}

/** The saved Place, limited to `studio`'s Segments. Without a usable one, the start of the Document. */
export function loadPlace(studio: Studio | null, store: Store | null = defaultStore()): Place {
  const start: Place = { page: studio ? 'studio' : 'home', cursor: null, top: 0 }
  if (!studio) return start
  const isSegment = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < studio.segments.length
  try {
    const saved = JSON.parse(store?.getItem(PLACE_KEY) ?? 'null') as Partial<Place> | null
    const cursor = saved?.cursor
    return {
      page: saved?.page === 'home' ? 'home' : 'studio',
      cursor:
        cursor && isSegment(cursor.segment) && Number.isInteger(cursor.offset)
          ? { segment: cursor.segment, offset: studio.snap(cursor.segment, cursor.offset) }
          : null,
      top: isSegment(saved?.top) ? saved.top : 0,
    }
  } catch {
    return start
  }
}

export type Align = 'auto' | 'start' | 'center' | 'end'

let active: ((index: number, align?: Align) => void) | null = null

/** Used by the virtualised CardList to receive scroll requests. Returns an unregister function. */
export function registerScroll(fn: (index: number, align?: Align) => void): () => void {
  active = fn
  return () => {
    if (active === fn) active = null
  }
}

/**
 * Bring Segment `index` (0-based) into view. The card list is virtualised, so
 * the card need not be rendered yet. `align` defaults to 'center'; 'auto'
 * scrolls only if the card is off screen. No-op when no Document is loaded.
 */
export function scrollToSegment(index: number, align: Align = 'center'): void {
  active?.(index, align)
}

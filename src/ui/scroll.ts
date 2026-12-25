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

/** Index of the first Segment showing below the sticky toolbar; 0 when no cards are rendered. */
export function topSegment(): number {
  const edge = document.querySelector('.toolbar')?.getBoundingClientRect().bottom ?? 0
  const rows = [...document.querySelectorAll<HTMLElement>('.vrow')]
  // Rows are not always in page order in the DOM, so take the lowest index in view.
  const visible = rows.filter((r) => r.getBoundingClientRect().bottom > edge + 8).map((r) => Number(r.dataset.index))
  return visible.length ? Math.min(...visible) : 0
}

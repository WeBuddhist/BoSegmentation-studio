/** Bring Segment `index` into view. Ticket 07's virtualised list replaces this. */
export function scrollToSegment(index: number): void {
  document.getElementById(`segment-${index}`)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
}

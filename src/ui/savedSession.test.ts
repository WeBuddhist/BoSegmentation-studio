import { describe, expect, it } from 'vitest'
import { loadDocument } from '../studio'
import { enc, PROSE_1, PROSE_2 } from '../studio/fixtures'
import { loadSession, saveSession, SESSION_KEY } from './savedSession'

function memory() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}
const doc = () => {
  const r = loadDocument(enc(`${PROSE_1}\n\n${PROSE_2}`), 'd.txt')
  if (!r.ok) throw new Error()
  return r.studio
}

describe('saved session', () => {
  it('restores the saved Document with its history', () => {
    const store = memory()
    const s = doc().mergeInline(0).undo().studio
    saveSession(s, store)
    const back = loadSession(store)!
    expect(back.segments).toEqual(s.segments)
    expect(back.canRedo).toBe(true)
  })
  it('keeps only the latest Document', () => {
    const store = memory()
    saveSession(doc().mergeInline(0), store)
    saveSession(doc(), store)
    expect(loadSession(store)!.segments.length).toBe(2)
  })
  it('tolerates missing, corrupt or throwing storage', () => {
    const store = memory()
    expect(loadSession(store)).toBeNull()
    store.setItem(SESSION_KEY, '{nope')
    expect(loadSession(store)).toBeNull()
    store.setItem(SESSION_KEY, '{"original":1}')
    expect(loadSession(store)).toBeNull()
    const broken = { getItem: () => { throw new Error() }, setItem: () => { throw new Error() }, removeItem: () => {} }
    expect(loadSession(broken)).toBeNull()
    expect(() => saveSession(doc(), broken)).not.toThrow()
  })
  it('reports whether saving worked', () => {
    const broken = { getItem: () => null, setItem: () => { throw new Error() }, removeItem: () => {} }
    expect(saveSession(doc(), memory())).toBe(true)
    expect(saveSession(doc(), broken)).toBe(false)
    expect(saveSession(doc(), null)).toBe(false)
  })
})

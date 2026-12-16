import { describe, expect, it } from 'vitest'
import { loadDocument, type Studio } from './index'
import { enc, PROSE_1, PROSE_2, VERSE, VERSE_LINE_1, VERSE_LINE_2 } from './fixtures'

function load(bytes: Uint8Array | string, name = 'doc.txt'): Studio {
  const result = loadDocument(typeof bytes === 'string' ? enc(bytes) : bytes, name)
  if (!result.ok) throw new Error('load failed: ' + result.error.kind)
  return result.studio
}
const texts = (s: Studio) => s.segments.map((x) => x.text)

describe('loading a text Document', () => {
  it('turns blocks separated by a blank line into Segments', () => {
    const s = load(`${PROSE_1}\n\n${PROSE_2}\n`)
    expect(texts(s)).toEqual([PROSE_1, PROSE_2])
    expect(s.segments.length).toBe(2)
  })

  it('keeps single line breaks inside a Segment as Lines', () => {
    const s = load(`${VERSE}\n\n${PROSE_2}`)
    expect(texts(s)).toEqual([`${VERSE_LINE_1}\n${VERSE_LINE_2}`, PROSE_2])
  })

  it('treats several blank or whitespace-only lines as one Boundary', () => {
    const s = load(`${PROSE_1}\n\n\n  \n\t\n${PROSE_2}`)
    expect(texts(s)).toEqual([PROSE_1, PROSE_2])
  })

  it('loads a file with no blank lines as one Segment', () => {
    expect(texts(load(`${PROSE_1}\n${PROSE_2}\n`))).toEqual([`${PROSE_1}\n${PROSE_2}`])
  })

  it('never trims: spaces at block edges are kept', () => {
    const s = load(`${PROSE_1}  \n\n  ${PROSE_2}`)
    expect(texts(s)).toEqual([`${PROSE_1}  `, `  ${PROSE_2}`])
  })

  it('removes a BOM and converts CRLF and CR to LF', () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...enc(`${VERSE_LINE_1}\r\n${VERSE_LINE_2}\r\n\r\n${PROSE_2}\r${PROSE_2}`)])
    expect(texts(load(bytes))).toEqual([`${VERSE_LINE_1}\n${VERSE_LINE_2}`, `${PROSE_2}\n${PROSE_2}`])
  })

  it('does not normalise Unicode', () => {
    const decomposed = 'ཀྵཱི' // sequences NFC would reorder
    expect(texts(load(decomposed))).toEqual([decomposed])
  })

  it('rejects invalid UTF-8 with a clear load error', () => {
    const r = loadDocument(new Uint8Array([0x41, 0xff, 0xfe, 0x42]), 'bad.txt')
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.error.kind).toBe('invalid-utf8')
      expect(r.error.message).toMatch(/UTF-8/)
    }
  })

  it('reports an empty file (or one with only blank lines) as an empty-file error', () => {
    for (const content of ['', '\n\n', '  \r\n \n']) {
      const r = loadDocument(enc(content), 'empty.txt')
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.error.kind).toBe('empty')
    }
  })

  it('reads .md exactly like .txt', () => {
    expect(texts(load('# ཀ\n\n*ཁ*', 'a.md'))).toEqual(['# ཀ', '*ཁ*'])
  })
})

describe('Export', () => {
  it('joins Segments with one blank line, LF endings and a final newline', () => {
    const s = load(`${PROSE_1}\r\n\r\n\r\n\r\n${VERSE}\r\n`)
    const out = s.export()
    expect(out.text).toBe(`${PROSE_1}\n\n${VERSE}\n`)
  })

  it('defaults to the uploaded format and names the file <name>_corrected.<ext>', () => {
    expect(load(PROSE_1, 'gsung.txt').export().fileName).toBe('gsung_corrected.txt')
    expect(load(PROSE_1, 'gsung.md').export().fileName).toBe('gsung_corrected.md')
    expect(load(PROSE_1, 'gsung.md').export('txt').fileName).toBe('gsung_corrected.txt')
    expect(load(PROSE_1, 'a.b.c.txt').export('md').fileName).toBe('a.b.c_corrected.md')
    expect(load(PROSE_1, 'noext').export().fileName).toBe('noext_corrected.txt')
  })

  it('exposes the uploaded format', () => {
    expect(load(PROSE_1, 'x.md').format).toBe('md')
    expect(load(PROSE_1, 'x.txt').format).toBe('txt')
  })

  it('round trips: export then reload gives the same Segments', () => {
    const original = load(`﻿༄༅།  །${PROSE_1}  \r\n\r\n \r\n${VERSE}\n\n\n  ${PROSE_2}`)
    for (const fmt of ['txt', 'md'] as const) {
      const out = original.export(fmt)
      const again = load(enc(out.text), out.fileName)
      expect(again.segments).toEqual(original.segments)
    }
  })
})

describe('export warnings', () => {
  const fromJson = (entries: unknown[], name = 'x.json') => {
    const r = loadDocument(enc(JSON.stringify(entries)), name)
    if (!r.ok) throw new Error('load failed')
    return r.studio
  }

  it('counts Segments whose text has a blank line when exporting as .txt or .md', () => {
    const s = fromJson([{ text: 'a\n \nb' }, { text: 'c\nd' }, { text: 'e\n' }])
    expect(s.export('txt').unsafeSegments).toBe(2)
    expect(s.export('md').unsafeSegments).toBe(2)
    expect(s.unsafeSegments('txt')).toBe(2)
  })

  it('has no unsafe Segments for .json export or for ordinary text', () => {
    const s = fromJson([{ text: 'a\n\nb' }, { text: 'c' }])
    expect(s.export('json').unsafeSegments).toBe(0)
    expect(s.unsafeSegments('json')).toBe(0)
    expect(fromJson([{ text: 'a\nb' }]).export('txt').unsafeSegments).toBe(0)
  })

  it('exposes notesOmitted(format) matching export', () => {
    const s = fromJson([{ text: 'a', note: 'x' }, { text: 'b' }])
    expect(s.notesOmitted('txt')).toBe(1)
    expect(s.notesOmitted('json')).toBe(0)
    expect(s.export('md').notesOmitted).toBe(1)
  })
})

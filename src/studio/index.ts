/**
 * Studio: the pure-TypeScript domain core of BoSegmentation Studio.
 * No browser or React dependencies. Public interface:
 *   loadDocument(bytes, fileName) -> LoadResult
 *   Studio.segments / .fileName / .format / .export(format?)
 *
 * State is the original Document plus a list of applied commands and a redo
 * list (both empty until later tickets add Split, Merge, Note edits and Undo).
 * The current Segments are the result of replaying the commands onto the
 * original, so later tickets add commands instead of reshaping state.
 */

import { computeChanges, type Changes } from './changes'
import { redoState, undoState, type ChangeLocation } from './history'
import { applyMerge, mergeExists, type MergeCommand } from './merge'
import { parseJsonSegments, serializeJsonSegments } from './json'

export type Format = 'txt' | 'md' | 'json'
export type ExportFormat = Format
export type { Changes } from './changes'

/** A unit of text. `note` is optional so Segments can carry a Note later. */
export interface Segment {
  readonly text: string
  readonly note?: string
}

import { applySplit, snap, splitOffset, syllableEdges, type SplitCommand } from './split'

/** Union grows as commands are added (set-note, ...). */
export type SetNoteCommand = { readonly type: 'set-note'; readonly segment: number; readonly note: string }
export type Command = SplitCommand | MergeCommand | SetNoteCommand

export interface StudioState {
  readonly original: {
    readonly fileName: string
    readonly format: Format
    readonly segments: readonly Segment[]
  }
  readonly commands: readonly Command[]
  readonly redo: readonly Command[]
}

export interface LoadError {
  kind: 'invalid-utf8' | 'empty' | 'invalid-json'
  message: string
}

export type LoadResult = { ok: true; studio: Studio } | { ok: false; error: LoadError }

export interface ExportResult {
  text: string
  fileName: string
  /** Notes dropped by the chosen format (always 0 for json). */
  notesOmitted: number
}

function apply(segments: readonly Segment[], command: Command): readonly Segment[] {
  switch (command.type) {
    case 'split':
      return applySplit(segments, command)
    case 'merge':
      return applyMerge(segments, command)
    case 'set-note':
      return applySetNote(segments, command)
  }
}

function applySetNote(segments: readonly Segment[], { segment, note }: SetNoteCommand): readonly Segment[] {
  return segments.map((s, i) => {
    if (i !== segment) return s
    if (note === '') return { text: s.text }
    return { ...s, note }
  })
}

export class Studio {
  readonly state: StudioState
  readonly segments: readonly Segment[]

  constructor(state: StudioState) {
    this.state = state
    this.segments = state.commands.reduce(apply, state.original.segments)
  }

  get fileName(): string {
    return this.state.original.fileName
  }

  get format(): Format {
    return this.state.original.format
  }

  /** Allowed split positions of Segment `index` (includes 0 and the text length). */
  syllableEdges(index: number): number[] {
    return syllableEdges(this.segments[index]?.text ?? '')
  }

  /** Nearest Syllable edge to `position` in Segment `index`; ties go to the later edge. */
  snap(index: number, position: number): number {
    return snap(this.segments[index]?.text ?? '', position)
  }

  /** Split Segment `index` at the Syllable edge nearest `position`. Returns this if nothing would change. */
  split(index: number, position: number): Studio {
    const seg = this.segments[index]
    if (!seg) return this
    const offset = splitOffset(seg.text, position)
    if (offset === null) return this
    return new Studio({
      ...this.state,
      commands: [...this.state.commands, { type: 'split', segment: index, offset }],
      redo: [],
    })
  }

  /** Merge inline at the Boundary after Segment `index`; returns this if there is none. */
  mergeInline(index: number): Studio {
    return this.merge(index, 'inline')
  }

  /** Merge as new Line at the Boundary after Segment `index`; returns this if there is none. */
  mergeAsNewLine(index: number): Studio {
    return this.merge(index, 'newline')
  }

  private merge(index: number, mode: 'inline' | 'newline'): Studio {
    if (!mergeExists(this.segments, index)) return this
    return new Studio({ ...this.state, commands: [...this.state.commands, { type: 'merge', index, mode }], redo: [] })
  }

  /** Set (or, with an empty string, remove) the Note of Segment `index`. Returns this if nothing would change. */
  setNote(index: number, note: string): Studio {
    const seg = this.segments[index]
    if (!seg || (seg.note ?? '') === note) return this
    return new Studio({
      ...this.state,
      commands: [...this.state.commands, { type: 'set-note', segment: index, note }],
      redo: [],
    })
  }

  /** Added/removed Boundaries versus the Original Segmentation, and which Segments changed. */
  changes(): Changes {
    return computeChanges(this.state.original.segments, this.segments)
  }

  get canUndo(): boolean {
    return this.state.commands.length > 0
  }

  get canRedo(): boolean {
    return this.state.redo.length > 0
  }

  /** Undo the last command. `at` is the Segment index where it happened (null if nothing to undo). */
  undo(): { studio: Studio; at: ChangeLocation } {
    const r = undoState(this.state)
    return r ? { studio: new Studio(r.state), at: r.at } : { studio: this, at: null }
  }

  /** Redo the last undone command. `at` is the Segment index where it happened (null if nothing to redo). */
  redo(): { studio: Studio; at: ChangeLocation } {
    const r = redoState(this.state)
    return r ? { studio: new Studio(r.state), at: r.at } : { studio: this, at: null }
  }

  /** The whole state as a plain, JSON-serialisable value (Document, Notes, commands, redo list). */
  snapshot(): StudioState {
    return JSON.parse(JSON.stringify(this.state)) as StudioState
  }

  export(format: ExportFormat = this.format): ExportResult {
    const dot = this.fileName.lastIndexOf('.')
    const base = dot > 0 ? this.fileName.slice(0, dot) : this.fileName
    const fileName = `${base}_corrected.${format}`
    if (format === 'json') return { text: serializeJsonSegments(this.segments), fileName, notesOmitted: 0 }
    return {
      text: this.segments.map((s) => s.text).join('\n\n') + '\n',
      fileName,
      notesOmitted: this.segments.filter((s) => s.note).length,
    }
  }
}

function formatOf(fileName: string): Format {
  const ext = fileName.slice(fileName.lastIndexOf('.') + 1).toLowerCase()
  return ext === 'md' ? 'md' : ext === 'json' ? 'json' : 'txt'
}

function parseBlankLineText(raw: string): Segment[] {
  const lines = raw.replace(/\r\n?/g, '\n').split('\n')
  const segments: Segment[] = []
  let block: string[] = []
  const flush = () => {
    if (block.length) segments.push({ text: block.join('\n') })
    block = []
  }
  for (const line of lines) {
    if (/^\s*$/.test(line)) flush()
    else block.push(line)
  }
  flush()
  return segments
}

export function loadDocument(bytes: Uint8Array, fileName: string): LoadResult {
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  } catch {
    return {
      ok: false,
      error: { kind: 'invalid-utf8', message: `"${fileName}" is not valid UTF-8, so it was not loaded.` },
    }
  }
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
  const format = formatOf(fileName)
  let segments: Segment[]
  if (format === 'json') {
    const parsed = parseJsonSegments(text)
    if (!parsed.ok && parsed.kind === 'invalid-json') {
      return { ok: false, error: { kind: 'invalid-json', message: `"${fileName}" was not loaded: ${parsed.detail}.` } }
    }
    segments = parsed.ok ? parsed.segments : []
  } else {
    segments = parseBlankLineText(text)
  }
  if (segments.length === 0) {
    return { ok: false, error: { kind: 'empty', message: `"${fileName}" is empty: there is no text to load.` } }
  }
  return {
    ok: true,
    studio: new Studio({
      original: { fileName, format, segments },
      commands: [],
      redo: [],
    }),
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function validSegments(v: unknown): v is Segment[] {
  return (
    Array.isArray(v) &&
    v.length > 0 &&
    v.every((s) => isObject(s) && typeof s.text === 'string' && (s.note === undefined || typeof s.note === 'string'))
  )
}

/** Replay `commands` from `segments`; null if any is malformed or no longer applies. */
function replayValid(segments: readonly Segment[], commands: unknown[]): boolean {
  let current = segments
  for (const c of commands) {
    if (!isObject(c) || typeof c.type !== 'string') return false
    let next: readonly Segment[] | undefined
    try {
      next = apply(current, c as unknown as Command)
    } catch {
      return false
    }
    if (!Array.isArray(next) || ((c.type === 'split' || c.type === 'merge') && next === current)) return false
    current = next
  }
  return true
}

/** Rebuild a Studio from a snapshot value; null if it is missing, corrupt or inconsistent. */
export function restoreStudio(value: unknown): Studio | null {
  if (!isObject(value) || !isObject(value.original)) return null
  const { original, commands, redo } = value
  const { fileName, format, segments } = original
  if (typeof fileName !== 'string' || (format !== 'txt' && format !== 'md' && format !== 'json')) return null
  if (!validSegments(segments) || !Array.isArray(commands) || !Array.isArray(redo)) return null
  if (!replayValid(segments, commands)) return null
  // Redo commands apply on top of the replayed commands, in reverse order.
  const applied = commands.reduce<readonly Segment[]>((acc, c) => apply(acc, c as Command), segments)
  if (!replayValid(applied, [...redo].reverse())) return null
  return new Studio({ original: { fileName, format, segments }, commands: commands as Command[], redo: redo as Command[] })
}

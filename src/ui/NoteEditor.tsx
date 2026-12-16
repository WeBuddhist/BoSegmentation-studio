import { useEffect, useRef, useState } from 'react'

interface NoteEditorProps {
  index: number
  note: string | undefined
  /** Called once per finished edit (blur or Esc) with the final text. */
  onSetNote: (note: string) => void
}

/** A card's Note, or an "Add note" link; clicking opens a multi-line box. */
export function NoteEditor({ index, note, onSetNote }: NoteEditorProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const box = useRef<HTMLTextAreaElement>(null)

  // Latest values for the unmount cleanup, which runs without a blur when the
  // virtual list drops this card mid-edit.
  const live = useRef({ editing, draft, onSetNote })
  live.current = { editing, draft, onSetNote }

  useEffect(() => {
    if (editing) box.current?.focus()
  }, [editing])

  useEffect(
    () => () => {
      const { editing: open, draft: text, onSetNote: commit } = live.current
      if (!open) return
      live.current.editing = false
      commit(text)
    },
    [],
  )

  function open() {
    setDraft(note ?? '')
    setEditing(true)
  }
  function finish() {
    if (!live.current.editing) return
    live.current.editing = false
    setEditing(false)
    onSetNote(draft)
  }

  if (editing) {
    return (
      <textarea
        ref={box}
        className="note-box"
        aria-label={`Note for Segment ${index + 1}`}
        value={draft}
        rows={Math.max(2, draft.split('\n').length)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={finish}
        onKeyDown={(e) => {
          // Keys belong to the box: never Split, Merge, navigation or undo of the Document.
          e.stopPropagation()
          if (e.key === 'Escape') {
            e.preventDefault()
            finish()
          }
        }}
      />
    )
  }
  return note ? (
    <button type="button" className="note" title="Edit note" onClick={open}>
      {note}
    </button>
  ) : (
    <button type="button" className="add-note" onClick={open}>
      Add note
    </button>
  )
}

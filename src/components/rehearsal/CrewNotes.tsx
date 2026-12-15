import { useEffect, useState } from 'react'
import { TIMING } from '@shared/constants'
import { COPY } from '@/lib/copy'

/** 剧组手记：等待生成时轮播三句后台小事。 */
export function CrewNotes() {
  const [index, setIndex] = useState(0)
  const notes = COPY.rehearsal.crewNotes

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % notes.length)
    }, TIMING.crewNoteRotate)
    return () => clearInterval(timer)
  }, [notes.length])

  return (
    <aside className="crew-notes" aria-label={COPY.rehearsal.crewNotesLabel}>
      <span className="crew-notes__label">{COPY.rehearsal.crewNotesLabel}</span>
      <p className="crew-notes__text" key={index}>
        {notes[index]}
      </p>
    </aside>
  )
}

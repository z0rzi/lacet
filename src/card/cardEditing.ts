import { createContext, useCallback, useContext, useState } from 'react'
import { cardSubject, type SectionProps } from './sectionProps'

// Turns the card into its editor.
export const EditCardContext = createContext<() => void>(() => {})

// For the Edit line at the end of the card's details.
export function useEditCard(): () => void {
  return useContext(EditCardContext)
}

const subjectKey = (props: SectionProps): string => {
  const { card, id, sport } = cardSubject(props)
  return `${card} ${id} ${sport}`
}

// Whether the card of a subject is being edited, in memory only. It belongs to the subject it was opened
// on: another subject, sport or card ends it, and the first one shown again does not bring it back.
export function useCardEditing(props: SectionProps | null): { editing: boolean; edit: () => void; leave: () => void } {
  const subject = props && subjectKey(props)
  const [edited, setEdited] = useState<string | null>(null)
  const editing = edited !== null && edited === subject
  if (edited !== null && !editing) setEdited(null)
  const edit = useCallback(() => setEdited(subject), [subject])
  const leave = useCallback(() => setEdited(null), [])
  return { editing, edit, leave }
}

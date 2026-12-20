import { useCallback, useRef, useState } from 'react'
import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { showToast } from '../components/toast'
import type { Sport } from '../sport/sport'
import { actionThrew } from './actionThrew'
import { changeSportFromSheet } from './mapRecording'
import { changeCompany, type SessionChange } from './recordingController'
import { selectCompany, useRecordingStore } from './recordingStore'

// Makes a change of the running session, and tells its failure: the session keeps its old value. A
// failed write is told only while the change is still the last one asked for, as a later one
// replaces its value.
async function changeOrTell(
  what: 'sport' | 'company',
  change: () => Promise<SessionChange>,
  isLast: () => boolean = () => true,
): Promise<void> {
  const failure = `Could not change the ${what}`
  try {
    if ((await change()) === 'failed' && isLast()) showToast(failure)
  } catch (error) {
    actionThrew(`change ${what} threw`, failure, error)
  }
}

// The title line's pencil and the sport sheet it opens in edit form, on the recording's sport and
// company. A sport chosen closes the sheet; a change of company leaves it open. Both apply at once.
export function useEditSheet(sport: Sport) {
  const ref = useRef<BottomSheetModal>(null)
  const company = useRecordingStore(selectCompany)
  // The company last asked for, shown until its change settles: a chip tapped meanwhile adds to it.
  const [asked, setAsked] = useState<readonly string[] | null>(null)
  const lastAsked = useRef<readonly string[] | null>(null)

  const onOpen = useCallback(() => ref.current?.present(), [])

  const onSelect = useCallback(async (next: Sport) => {
    ref.current?.dismiss()
    await changeOrTell('sport', () => changeSportFromSheet(next))
  }, [])

  const onCompanyChange = useCallback(async (names: readonly string[]) => {
    const isLast = () => lastAsked.current === names
    lastAsked.current = names
    setAsked(names)
    await changeOrTell('company', () => changeCompany(names), isLast)
    if (isLast()) setAsked(null)
  }, [])

  return { onOpen, sheet: { ref, sport, onSelect, company: asked ?? company, onCompanyChange, form: 'edit' as const } }
}

import { useState, type RefObject } from 'react'
import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { FormTextInput, SubmitButton } from '../components/form'
import { ModalSheet } from '../components/ModalSheet'
import { capitalised } from './format'

// The name in a box the sheet keeps above the keyboard, and Rename, which needs a name that is
// neither blank nor the one it has. The name renamed stays quoted under the title once the box no
// longer holds it, as the Alerts quote theirs, which the device-check toolkit reads.
export function RenameSheet({
  ref,
  name,
  noun,
  onRename,
  onDismiss,
}: {
  ref: RefObject<BottomSheetModal | null>
  name: string
  noun: string
  onRename: (name: string) => Promise<void>
  onDismiss: () => void
}) {
  const [draft, setDraft] = useState(name)
  const [busy, setBusy] = useState(false)
  const trimmed = draft.trim()
  const disabled = busy || trimmed.length === 0 || trimmed === name
  const submit = async () => {
    if (disabled) return
    setBusy(true)
    try {
      await onRename(trimmed)
    } finally {
      setBusy(false)
    }
  }
  return (
    <ModalSheet ref={ref} title={`Rename ${noun}`} subtitle={`"${name}"`} onDismiss={onDismiss}>
      <FormTextInput
        inSheet
        accessibilityLabel={`${capitalised(noun)} name`}
        value={draft}
        onChangeText={setDraft}
        placeholder="Name"
        onSubmitEditing={() => void submit()}
      />
      <SubmitButton label="Rename" accessibilityLabel="Rename" busy={busy} disabled={disabled} onPress={() => void submit()} />
    </ModalSheet>
  )
}

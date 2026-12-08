import React from 'react'
import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { ModalSheet } from '../components/ModalSheet'
import { EnumSelector } from '../components/EnumSelector'
import { SubmitButton } from '../components/form'
import { sportField, type Sport } from '../sport/sport'

// The sport of a recording. In its start form, the sport a recording starts with and "Start now",
// whose background fills as the countdown to the start runs; closing it records nothing. In its edit
// form, the running recording's sport, which its holder changes on a choice.
export function SportSheet({
  ref,
  sport,
  onSelect,
  ...variant
}: {
  ref: React.RefObject<BottomSheetModal | null>
  sport: Sport
  onSelect: (sport: Sport) => void
} & ({ form: 'start'; onStart: () => void; progress: number; onDismiss: () => void } | { form: 'edit' })) {
  return (
    <ModalSheet
      ref={ref}
      title={variant.form === 'start' ? 'New recording' : 'Sport'}
      onDismiss={variant.form === 'start' ? variant.onDismiss : undefined}
    >
      <EnumSelector field={sportField} value={sport} onChange={onSelect} />
      {variant.form === 'start' && (
        <SubmitButton
          label="Start now"
          accessibilityLabel="Start now"
          busy={false}
          disabled={false}
          onPress={variant.onStart}
          progress={variant.progress}
        />
      )}
    </ModalSheet>
  )
}

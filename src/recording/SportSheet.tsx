import React, { useState } from 'react'
import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { ModalSheet } from '../components/ModalSheet'
import { EnumSelector } from '../components/EnumSelector'
import { FormField, SubmitButton } from '../components/form'
import { featureIsOn } from '../features'
import { LINKS_FIELD_OF_PAIR } from '../fields/storedFields'
import { NamesInput } from '../namedChoices/NamesInput'
import { usePreferencesStore } from '../settings/preferencesStore'
import { sportField, type Sport } from '../sport/sport'

interface StartForm {
  form: 'start'
  // "+" turned into its box, before any name is given.
  onNameBoxOpen: () => void
  onStart: () => void
  progress: number
  onDismiss: () => void
}

// The sport of a recording and, while People is on, its company. The start form holds what a
// recording starts with, and "Start now", whose background fills as the countdown to the start runs;
// closing it records nothing. The edit form holds the running recording's, which its holder changes
// on a choice.
export function SportSheet({
  ref,
  sport,
  onSelect,
  company,
  onCompanyChange,
  ...variant
}: {
  ref: React.RefObject<BottomSheetModal | null>
  sport: Sport
  onSelect: (sport: Sport) => void
  company: readonly string[]
  onCompanyChange: (names: readonly string[]) => void
} & (StartForm | { form: 'edit' })) {
  const asksCompany = usePreferencesStore((s) => featureIsOn('people', s.featureSwitches))
  const start = variant.form === 'start' ? variant : null
  return (
    <ModalSheet ref={ref} title={start ? 'New recording' : 'Sport'} onDismiss={start?.onDismiss}>
      <EnumSelector field={sportField} value={sport} onChange={onSelect} />
      {asksCompany && <CompanyField company={company} onChange={onCompanyChange} onBoxOpen={start?.onNameBoxOpen} />}
      {start && (
        <SubmitButton
          label="Start now"
          accessibilityLabel="Start now"
          busy={false}
          disabled={false}
          onPress={start.onStart}
          progress={start.progress}
        />
      )}
    </ModalSheet>
  )
}

const COMPANY_LABEL = 'Who is coming'

// The company as the companions' names input. It is mounted with the sheet's content, so each
// presentation opens with "+" closed.
function CompanyField({
  company,
  onChange,
  onBoxOpen,
}: {
  company: readonly string[]
  onChange: (names: readonly string[]) => void
  onBoxOpen?: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <FormField label={COMPANY_LABEL}>
      <NamesInput
        field={LINKS_FIELD_OF_PAIR.companions}
        label={COMPANY_LABEL}
        inSheet
        value={company}
        onChange={(change) => onChange(change(company))}
        open={open}
        onOpen={() => {
          setOpen(true)
          onBoxOpen?.()
        }}
        onClose={() => setOpen(false)}
      />
    </FormField>
  )
}

import { useCallback, useState } from 'react'
import { Alert, Pressable, StyleSheet, Text } from 'react-native'
import type { ActivityFormFields, ActivityMetrics } from '../data/activities/types'
import { EnumSelector } from '../components/EnumSelector'
import { StarsInput } from '../components/StarsInput'
import { MetricsGrid } from '../components/MetricsGrid'
import { HeaderAction } from '../components/HeaderAction'
import { FormField, FormScreen, FormTextInput, SubmitButton } from '../components/form'
import { sportField, type Sport } from '../sport/sport'
import { readEnumValue } from '../fields/enumValue'
import { fieldsOn, savedFieldValues, type EnteredValues } from '../fields/fields'
import type { Field, LinksField } from '../fields/storedFields'
import { usePreferencesStore } from '../settings/preferencesStore'
import { saveFormName } from './defaultName'
import { activityMetricTiles } from './format'
import { useTheme } from '../theme/useTheme'
import { errorClass, logEvent } from '../log'
import { NamesInput } from '../namedChoices/NamesInput'

export function ActivityForm({
  metrics,
  initialSport,
  initialValues,
  linkedTrailName,
  startedAt,
  onSave,
  onDiscard,
}: {
  metrics: ActivityMetrics
  initialSport: Sport
  // The values the fields open with; a field absent opens empty.
  initialValues: EnteredValues
  linkedTrailName: string | null
  startedAt: number
  onSave: (values: ActivityFormFields) => Promise<void>
  onDiscard: () => Promise<void>
}) {
  const c = useTheme()
  // The sport offered until the user chooses one.
  const [chosenSport, setSport] = useState<Sport | null>(null)
  const sport = chosenSport ?? initialSport
  const [typedName, setTypedName] = useState<string | null>(null)
  const [entered, setEntered] = useState<EnteredValues>(initialValues)
  // The names field whose "+" is a text box: one at a time.
  const [openNames, setOpenNames] = useState<LinksField['code'] | null>(null)
  const [leaving, setLeaving] = useState(false)
  // The renames and merges being written: a save waits for them, or it would store the old name again.
  const [nameWrites, setNameWrites] = useState(0)
  const whileBusy = useCallback(async <T,>(write: () => Promise<T>): Promise<T> => {
    setNameWrites((writes) => writes + 1)
    try {
      return await write()
    } finally {
      setNameWrites((writes) => writes - 1)
    }
  }, [])
  const busy = leaving || nameWrites > 0
  const switches = usePreferencesStore((s) => s.featureSwitches)
  const name = saveFormName(typedName, sport, linkedTrailName, startedAt)
  const fieldValues = savedFieldValues(entered, switches)

  const canSave = name.trim().length > 0 && !busy

  // A field's input, given the value it holds and entering what it gives: an enum field's chips,
  // through the selector the sport's chips use, a text box, a row of stars, or the chips of the
  // names its pair knows.
  const fieldControl = (field: Field) => {
    if (field.storage === 'links') {
      const onChange = (change: (names: readonly string[]) => readonly string[]) =>
        setEntered((prev) => ({ ...prev, [field.code]: change(prev[field.code] ?? []) }))
      // A box closing only closes its own, as its blur can come after another opened.
      const onClose = () => setOpenNames((open) => (open === field.code ? null : open))
      switch (field.input.kind) {
        case 'names':
          return (
            <NamesInput
              field={field}
              value={entered[field.code] ?? []}
              onChange={onChange}
              whileBusy={whileBusy}
              open={openNames === field.code}
              onOpen={() => setOpenNames(field.code)}
              onClose={onClose}
            />
          )
      }
    }
    if (field.columnType === 'integer') {
      const onChange = (stars: number | null) => setEntered((prev) => ({ ...prev, [field.column]: stars }))
      switch (field.input.kind) {
        case 'stars':
          return <StarsInput count={field.value.count} value={entered[field.column] ?? null} onChange={onChange} />
      }
    }
    const value = entered[field.column] ?? null
    const onChange = (text: string | null) => setEntered((prev) => ({ ...prev, [field.column]: text }))
    switch (field.input.kind) {
      case 'enum':
        return field.input.field.open((typed) => (
          <EnumSelector optional field={typed} value={readEnumValue(typed, value)} onChange={onChange} />
        ))
      case 'text':
        return <FormTextInput value={value ?? ''} onChangeText={onChange} placeholder="Optional" multiline={field.input.multiline} />
    }
  }

  const handleSave = useCallback(async () => {
    setLeaving(true)
    try {
      await onSave({ name: name.trim(), sport, ...fieldValues })
    } catch (error) {
      logEvent('error', 'error', 'saving the activity failed', { errorClass: errorClass(error) })
      Alert.alert('Could not save activity', 'Something went wrong while saving. Please try again.')
      setLeaving(false)
    }
  }, [fieldValues, name, onSave, sport])

  const handleDiscard = useCallback(() => {
    Alert.alert('Discard activity?', 'This recording will be permanently deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          setLeaving(true)
          onDiscard().catch((error) => {
            logEvent('error', 'error', 'discarding the activity failed', { errorClass: errorClass(error) })
            Alert.alert('Could not discard', 'Something went wrong. Please try again.')
            setLeaving(false)
          })
        },
      },
    ])
  }, [onDiscard])

  return (
    <FormScreen>
      <HeaderAction icon="save-outline" accessibilityLabel="Save" disabled={!canSave} onPress={handleSave} />

      <MetricsGrid items={activityMetricTiles(metrics, 'form')} />

      <FormField label="Sport *">
        <EnumSelector field={sportField} value={sport} onChange={setSport} />
      </FormField>

      <FormField label="Name *">
        <FormTextInput value={name} onChangeText={setTypedName} placeholder="Activity name" />
      </FormField>

      {fieldsOn(switches).map((field) => (
        <FormField key={field.code} label={field.label}>
          {fieldControl(field)}
        </FormField>
      ))}

      <SubmitButton
        accessibilityLabel="Save activity"
        label="Save activity"
        busy={busy}
        disabled={!canSave}
        onPress={handleSave}
      />
      {!canSave && !busy && (
        <Text style={[styles.hint, { color: c.onSurfaceVariant }]}>A name is needed.</Text>
      )}

      <Pressable accessibilityLabel="Discard activity" disabled={busy} onPress={handleDiscard} style={styles.discard}>
        <Text style={[styles.discardLabel, { color: c.danger }]}>Discard</Text>
      </Pressable>
    </FormScreen>
  )
}

const styles = StyleSheet.create({
  hint: { fontSize: 13, textAlign: 'center' },
  discard: { marginTop: 4, paddingVertical: 12, alignItems: 'center' },
  discardLabel: { fontSize: 15, fontWeight: '600' },
})

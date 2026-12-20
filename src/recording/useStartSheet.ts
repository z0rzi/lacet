import { useCallback, useRef, useState } from 'react'
import { Alert } from 'react-native'
import { useRouter } from 'expo-router'
import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { usePreferencesStore } from '../settings/preferencesStore'
import { DEFAULT_SPORT, type Sport } from '../sport/sport'
import { useMapStore } from '../store/mapStore'
import { useTrailsStore } from '../store/trailsStore'
import { actionThrew } from './actionThrew'
import { captureRefusalAlert } from './captureAlerts'
import { startFromSheet } from './mapRecording'
import { prepareStart, promptForStart, type CaptureRefusal, type SheetStartTrigger } from './recordingController'
import { startSheetSport } from './startSheetSport'
import { useStartCountdown } from './useStartCountdown'

// ▶ and the start sheet it presents. The prompts come before the sheet, so a sport is never chosen
// for a start that is then refused; closing the sheet records nothing. The sheet starts by itself at
// the end of its countdown, unless a sport, a companion or "+" is touched first. The company starts
// empty at each presentation and goes no further than a recording started.
export function useStartSheet() {
  const router = useRouter()
  const ref = useRef<BottomSheetModal>(null)
  const [sport, setSport] = useState<Sport>(DEFAULT_SPORT)
  const [company, setCompany] = useState<readonly string[]>([])
  // A presentation starts one recording: a tap as the countdown ends, or during the sheet's closing,
  // starts nothing more.
  const started = useRef(false)

  const showNoStart = useCallback(
    (result: 'already-active' | CaptureRefusal) => {
      if (result === 'already-active') {
        router.push('/activity/save')
        return
      }
      const { title, message } = captureRefusalAlert(result, 'start')
      Alert.alert(title, message)
    },
    [router],
  )

  const start = useCallback(
    async (trigger: SheetStartTrigger) => {
      if (started.current) return
      started.current = true
      ref.current?.dismiss()
      try {
        const result = await startFromSheet(sport, company, trigger)
        if (result !== 'started') showNoStart(result)
      } catch (error) {
        actionThrew('start recording threw', 'Could not start recording', error, { step: 'start' })
      }
    },
    [showNoStart, sport, company],
  )
  const onDue = useCallback(() => void start('countdown'), [start])
  const { progress, begin, touch, cancel } = useStartCountdown(onDue)

  const onPlay = useCallback(async () => {
    try {
      const result = await prepareStart(promptForStart)
      if (result !== 'ready') {
        showNoStart(result)
        return
      }
      setSport(startSheetSport(useMapStore.getState().selection, useTrailsStore.getState().trails, usePreferencesStore.getState().lastSport))
      setCompany([])
      started.current = false
      ref.current?.present()
      begin()
    } catch (error) {
      actionThrew('start recording threw', 'Could not start recording', error, { step: 'prompts' })
    }
  }, [showNoStart, begin])

  const onSelect = useCallback(
    (next: Sport) => {
      touch()
      setSport(next)
    },
    [touch],
  )

  const onCompanyChange = useCallback(
    (names: readonly string[]) => {
      touch()
      setCompany(names)
    },
    [touch],
  )

  const onStart = useCallback(() => void start('tap'), [start])

  return {
    onPlay,
    sheet: {
      ref,
      sport,
      onSelect,
      form: 'start' as const,
      company,
      onCompanyChange,
      onNameBoxOpen: touch,
      onStart,
      progress,
      onDismiss: cancel,
    },
  }
}

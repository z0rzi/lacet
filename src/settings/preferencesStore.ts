import { create, type Mutate, type StoreApi, type UseBoundStore } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { errorClass, logEvent } from '../log'
import { writesAfterHydration } from '../store/writesAfterHydration'
import { isPaceSpeedMode, nextPaceSpeedMode, type PaceSpeedMode } from './paceSpeedMode'
import { DEFAULT_SPORT, readSport, SPORT_CODES, sportInfo, type Sport } from '../sport/sport'
import { featureInfo, featureIsOn, SWITCHABLE_FEATURE_CODES, type FeatureSwitches, type SwitchableFeatureCode } from '../features/features'

// Display only: widens the slope-colour bands on the elevation graph and the map route. It never
// reaches stored metrics (see elevation/slope.ts displaySlopeBands, architecture/importRules).
export const ELEVATION_SMOOTHING_PRESETS = [0, 25, 50, 100, 200] as const

// The modes chosen by a tap, by sport; a sport absent from it is on its default.
type PaceSpeedBySport = Partial<Record<Sport, PaceSpeedMode>>

export function paceSpeedModeOf(sport: Sport, chosen: PaceSpeedBySport): PaceSpeedMode {
  return chosen[sport] ?? sportInfo(sport).defaultPaceSpeed
}

function withPaceSpeedToggled(chosen: PaceSpeedBySport, sport: Sport): PaceSpeedBySport {
  const mode = nextPaceSpeedMode(paceSpeedModeOf(sport, chosen))
  const others = { ...chosen }
  delete others[sport]
  return mode === sportInfo(sport).defaultPaceSpeed ? others : { ...others, [sport]: mode }
}

function readPaceSpeedBySport(stored: unknown): PaceSpeedBySport {
  const entries = (stored ?? {}) as Record<string, unknown>
  return Object.fromEntries(
    SPORT_CODES.flatMap((sport) => {
      const mode = entries[sport]
      return isPaceSpeedMode(mode) ? [[sport, mode]] : []
    }),
  )
}

function withFeatureSet(switches: FeatureSwitches, code: SwitchableFeatureCode, on: boolean): FeatureSwitches {
  const others = { ...switches }
  delete others[code]
  return on === featureInfo(code).startsOn ? others : { ...others, [code]: on }
}

function readFeatureSwitches(stored: unknown): FeatureSwitches {
  const entries = (stored ?? {}) as Record<string, unknown>
  return Object.fromEntries(
    SWITCHABLE_FEATURE_CODES.flatMap((code) => {
      const on = entries[code]
      return typeof on === 'boolean' ? [[code, on]] : []
    }),
  )
}

interface PreferencesStore {
  paceSpeedBySport: PaceSpeedBySport
  togglePaceSpeed: (sport: Sport) => void
  featureSwitches: FeatureSwitches
  setFeatureOn: (code: SwitchableFeatureCode, on: boolean) => void
  elevationSmoothingMeters: number
  setElevationSmoothing: (meters: number) => void
  // The sport the start sheet opens on when no trail is selected.
  lastSport: Sport
  setLastSport: (sport: Sport) => void
}

type PersistedPreferences = Pick<PreferencesStore, 'paceSpeedBySport' | 'featureSwitches' | 'elevationSmoothingMeters' | 'lastSport'>

function mergeHydrated(persisted: unknown, current: PreferencesStore): PreferencesStore {
  const restored = (persisted ?? {}) as Partial<PersistedPreferences>
  return {
    ...current,
    paceSpeedBySport: readPaceSpeedBySport(restored.paceSpeedBySport ?? current.paceSpeedBySport),
    featureSwitches: readFeatureSwitches(restored.featureSwitches ?? current.featureSwitches),
    elevationSmoothingMeters: restored.elevationSmoothingMeters ?? current.elevationSmoothingMeters,
    lastSport: readSport(restored.lastSport ?? current.lastSport),
  }
}

// Annotated because the storage reads the store's own hydration status.
type PreferencesStoreHook = UseBoundStore<
  Mutate<StoreApi<PreferencesStore>, [['zustand/persist', PersistedPreferences]]>
>

export const usePreferencesStore: PreferencesStoreHook = create<PreferencesStore>()(
  persist(
    (set, get) => ({
      paceSpeedBySport: {},
      togglePaceSpeed: (sport) => set((s) => ({ paceSpeedBySport: withPaceSpeedToggled(s.paceSpeedBySport, sport) })),
      featureSwitches: {},
      setFeatureOn: (code, on) => {
        if (featureIsOn(code, get().featureSwitches) === on) return
        set((s) => ({ featureSwitches: withFeatureSet(s.featureSwitches, code, on) }))
        logEvent('info', 'settings', 'feature switched', { feature: code, on })
      },
      elevationSmoothingMeters: 50,
      setElevationSmoothing: (meters) => set({ elevationSmoothingMeters: meters }),
      lastSport: DEFAULT_SPORT,
      setLastSport: (sport) => set({ lastSport: sport }),
    }),
    {
      name: 'onfoot-preferences',
      storage: writesAfterHydration(
        createJSONStorage<PersistedPreferences>(() => AsyncStorage),
        () => usePreferencesStore.persist.hasHydrated(),
      ),
      partialize: (s) => ({
        paceSpeedBySport: s.paceSpeedBySport,
        featureSwitches: s.featureSwitches,
        elevationSmoothingMeters: s.elevationSmoothingMeters,
        lastSport: s.lastSport,
      }),
      merge: mergeHydrated,
      // Defaults are a complete state, so nothing waits on hydration: a failure is only logged.
      onRehydrateStorage: () => (_, error) => {
        if (error) logEvent('warn', 'launch', 'preferences hydration failed, defaults used', { errorClass: errorClass(error) })
      },
    },
  ),
)

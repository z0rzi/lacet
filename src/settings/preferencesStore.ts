import { create, type Mutate, type StoreApi, type UseBoundStore } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { settingsStorage } from '../data/settings/settingsStorage'
import { errorClass, logEvent } from '../log'
import { writesAfterHydration } from '../store/writesAfterHydration'
import { isPaceSpeedMode, nextPaceSpeedMode, type PaceSpeedMode } from './paceSpeedMode'
import { DEFAULT_SPORT, readSport, SPORT_CODES, sportInfo, type Sport } from '../sport/sport'
import { changedLayout, type LayoutChange } from '../card/layoutChanges'
import type { Card, CardSubject } from '../card/sectionProps'
import { cardLayout, CARDS, defaultLayout, isArranged, sameLayout, sectionsToShow, type CardLayout, type CardLayouts } from '../card/sections'
import { readLayout } from '../card/storedLayout'
import { featureInfo, featureIsOn, SWITCHABLE_FEATURE_CODES, type FeatureSwitches, type SwitchableFeatureCode } from '../features'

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

function withCardLayout(arranged: CardLayouts, sport: Sport, card: Card, layout: CardLayout): CardLayouts {
  const { [sport]: sportCards, ...otherSports } = arranged
  const cards = { ...sportCards }
  delete cards[card]
  if (!sameLayout(layout, defaultLayout(card))) cards[card] = layout
  return Object.keys(cards).length === 0 ? otherSports : { ...otherSports, [sport]: cards }
}

function readCardLayouts(stored: unknown): CardLayouts {
  const entries = (stored ?? {}) as Partial<Record<string, Partial<Record<string, unknown>> | null>>
  return SPORT_CODES.flatMap((sport) => CARDS.map((card) => ({ sport, card }))).reduce<CardLayouts>(
    (arranged, { sport, card }) =>
      withCardLayout(arranged, sport, card, readLayout(entries[sport]?.[card], defaultLayout(card))),
    {},
  )
}

interface PreferencesStore {
  paceSpeedBySport: PaceSpeedBySport
  togglePaceSpeed: (sport: Sport) => void
  featureSwitches: FeatureSwitches
  setFeatureOn: (code: SwitchableFeatureCode, on: boolean) => void
  cardLayouts: CardLayouts
  // A change made on the card of a subject, which decides the sections it shows.
  changeCardLayout: (subject: Omit<CardSubject, 'id'>, change: LayoutChange) => void
  resetCardLayout: (sport: Sport, card: Card) => void
  elevationSmoothingMeters: number
  setElevationSmoothing: (meters: number) => void
  // The sport the start sheet opens on when no trail is selected.
  lastSport: Sport
  setLastSport: (sport: Sport) => void
}

type PersistedPreferences = Pick<
  PreferencesStore,
  'paceSpeedBySport' | 'featureSwitches' | 'cardLayouts' | 'elevationSmoothingMeters' | 'lastSport'
>

function mergeHydrated(persisted: unknown, current: PreferencesStore): PreferencesStore {
  const restored = (persisted ?? {}) as Partial<PersistedPreferences>
  return {
    ...current,
    paceSpeedBySport: readPaceSpeedBySport(restored.paceSpeedBySport ?? current.paceSpeedBySport),
    featureSwitches: readFeatureSwitches(restored.featureSwitches ?? current.featureSwitches),
    cardLayouts: readCardLayouts(restored.cardLayouts ?? current.cardLayouts),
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
      cardLayouts: {},
      changeCardLayout: ({ sport, card, facts }, change) => {
        const layout = cardLayout(sport, card, get().cardLayouts)
        // The font scale sizes the head alone, which no change reads.
        const next = changedLayout(layout, sectionsToShow(layout, facts, get().featureSwitches, 1), change)
        if (next === layout) return
        set((s) => ({ cardLayouts: withCardLayout(s.cardLayouts, sport, card, next) }))
        logEvent('info', 'settings', 'card layout changed', { card, sport, change: change.kind, section: change.section })
      },
      resetCardLayout: (sport, card) => {
        if (!isArranged(sport, card, get().cardLayouts)) return
        set((s) => ({ cardLayouts: withCardLayout(s.cardLayouts, sport, card, defaultLayout(card)) }))
        logEvent('info', 'settings', 'card layout changed', { card, sport, change: 'reset' })
      },
      elevationSmoothingMeters: 50,
      setElevationSmoothing: (meters) => set({ elevationSmoothingMeters: meters }),
      lastSport: DEFAULT_SPORT,
      setLastSport: (sport) => set({ lastSport: sport }),
    }),
    {
      name: 'onfoot-preferences',
      storage: writesAfterHydration(
        createJSONStorage<PersistedPreferences>(() => settingsStorage),
        () => usePreferencesStore.persist.hasHydrated(),
      ),
      partialize: (s) => ({
        paceSpeedBySport: s.paceSpeedBySport,
        featureSwitches: s.featureSwitches,
        cardLayouts: s.cardLayouts,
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

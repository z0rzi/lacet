import { create } from 'zustand'
import { createLatestWins } from '../async/latestWins'
import { nextFrame } from '../async/nextFrame'
import { activitiesRepository, type Activity } from '../data/activities'
import { trailsRepository } from '../data/trails'
import { buildElevationProfile, perBand } from '../elevation'
import { errorClass, logEvent, toOneDecimal, toTwoDecimals } from '../log'
import type { Sport } from '../sport/sport'
import { useActivitiesStore } from '../store/activitiesStore'
import { measureOuting, type OutingMeasure } from './outingMeasure'
import { outingIds, personalCurve, sportFormulaFactor, startingCurve, type PersonalCurve } from './personalCurve'
import { trailMatcher, type TrailEles } from './trailMatcher'

interface CurveStore {
  // The curve last read of each sport. Screens read it through selectCurve, which stands in for one
  // not read yet or with no qualifying outing.
  curves: Partial<Record<Sport, PersonalCurve>>
  // Asks for the sport's curve and follows it until the returned function is called. Reads it unless
  // the one held is up to date or on its way.
  watch: (sport: Sport) => () => void
}

interface SportReads {
  // How many callers follow the sport's curve: it is on screen while there is one.
  watchers: number
  // The activities store's version at the start of the last read; null before the first one and after
  // a failed one. Any other version than the current one means the activities have changed since.
  readAtVersion: number | null
  applyLatest: ReturnType<typeof createLatestWins>
}

// The Personal curve of each sport, kept once read. It follows the activities: a change of the
// activities store's version reads the curves on screen again at once, and the others when next
// asked. The activities store never imports this one.
export const useCurveStore = create<CurveStore>((set) => {
  const readsBySport = new Map<Sport, SportReads>()

  const readsOf = (sport: Sport): SportReads => {
    const held = readsBySport.get(sport)
    if (held) return held
    const reads: SportReads = { watchers: 0, readAtVersion: null, applyLatest: createLatestWins() }
    readsBySport.set(sport, reads)
    return reads
  }

  const readIfStale = async (sport: Sport, reads: SportReads) => {
    const { version } = useActivitiesStore.getState()
    if (reads.readAtVersion === version) return
    reads.readAtVersion = version
    const startedAt = performance.now()
    try {
      await reads.applyLatest(
        (isOvertaken) => readCurve(sport, isOvertaken),
        (curve) => {
          set((s) => ({ curves: { ...s.curves, [sport]: curve } }))
          logEvent('info', 'recording', 'personal curve read', curveDetail(sport, curve, performance.now() - startedAt))
        },
      )
    } catch (error) {
      if (reads.readAtVersion === version) reads.readAtVersion = null
      logEvent('warn', 'recording', 'personal curve read failed', { errorClass: errorClass(error) })
    }
  }

  useActivitiesStore.subscribe((activities, previous) => {
    if (activities.version === previous.version) return
    for (const [sport, reads] of readsBySport) {
      if (reads.watchers > 0) void readIfStale(sport, reads)
    }
  })

  return {
    curves: {},
    watch: (sport) => {
      const reads = readsOf(sport)
      reads.watchers++
      void readIfStale(sport, reads)
      return () => {
        reads.watchers--
      }
    },
  }
})

// The sport's starting curve until a read has found an outing that qualifies; none for a sport without one.
export const selectCurve = (sport: Sport) => (s: CurveStore): PersonalCurve | null => {
  const read = s.curves[sport]
  return read && read.qualified > 0 ? read : startingCurve(sport)
}

// One outing is read and measured at a time, with a frame between two. An overtaken read stops there:
// what it returns is dropped.
async function readCurve(sport: Sport, isOvertaken: () => boolean): Promise<PersonalCurve> {
  const ids = outingIds(await activitiesRepository.listOverviewRows(), sport, Date.now())
  const trailElesOf = trailElesReader()
  const outings: OutingMeasure[] = []
  for (const [i, id] of ids.entries()) {
    if (i > 0) await nextFrame()
    if (isOvertaken()) break
    const activity = await activitiesRepository.getActivity(id)
    if (activity) outings.push(measureOuting(activity.geometry.segments, await trailElesOf(activity)))
  }
  return personalCurve(outings, sportFormulaFactor(sport))
}

// Gives the altitudes of an outing's linked trail along its points, none without a trail or where the
// trail has no profile. Each trail is read once.
function trailElesReader(): (activity: Activity) => Promise<TrailEles> {
  const matchers = new Map<number, ReturnType<typeof trailMatcher> | null>()
  return async ({ linkedTrailId, geometry }) => {
    if (linkedTrailId === null) return []
    let matcher = matchers.get(linkedTrailId)
    if (matcher === undefined) {
      const trail = await trailsRepository.getTrail(linkedTrailId)
      const profile = trail && buildElevationProfile(trail.geometry.segments)
      matcher = profile && trailMatcher(profile)
      matchers.set(linkedTrailId, matcher)
    }
    return matcher ? matcher(geometry.segments.flat()) : []
  }
}

// What a curve was learned from: no name, date or place of an outing.
function curveDetail(sport: Sport, { qualified, counted, wholeFactor, multipliers }: PersonalCurve, ms: number) {
  return {
    sport,
    qualified,
    counted,
    wholeFactor: toTwoDecimals(wholeFactor),
    multipliers: perBand((band) => toTwoDecimals(multipliers[band])),
    ms: toOneDecimal(ms),
  }
}

import { create } from 'zustand'
import { createLatestWins } from '../async/latestWins'
import { distinctNames, nameKey } from '../data/namedLinks/nameKey'
import { perBand } from '../elevation'
import { errorClass, logEvent, toOneDecimal, toTwoDecimals } from '../log'
import type { Sport } from '../sport/sport'
import { useActivitiesStore } from '../store/activitiesStore'
import { companionCurve, hasSetThePace, type CompanionCurve } from './companionCurve'
import { personalCurve, sportFormulaFactor, startingCurve, type PersonalCurve } from './personalCurve'
import { savedOutingsReader, WALKER, type CurveOwner, type SavedOuting } from './savedOutings'

type CompanionCurves = ReadonlyMap<string, CompanionCurve>

interface CurveStore {
  // The Personal curve last read of each sport. Screens read it through selectCurve, which stands in for
  // one not read yet or with no qualifying outing.
  curves: Partial<Record<Sport, PersonalCurve>>
  // The Companion curves last read of each sport, by the key of the companion's name. Screens read them
  // through selectCompanionCurves.
  companionCurves: Partial<Record<Sport, CompanionCurves>>
  // Asks for the sport's curves, the walker's and those of the company's names, and follows them until
  // the returned function is called. Reads those that are neither up to date nor on their way.
  watch: (sport: Sport, company: readonly string[]) => () => void
}

interface CurveReads {
  sport: Sport
  owner: CurveOwner
  // How many callers follow the curve: it is on screen while there is one.
  watchers: number
  // The activities store's version at the start of the last read; null before the first one and after
  // a failed one. Any other version than the current one means the activities have changed since.
  readAtVersion: number | null
  // The end of the last read, landed, overtaken or failed.
  lastRead: Promise<void>
  applyLatest: ReturnType<typeof createLatestWins>
}

// The Personal curve and the Companion curves of each sport, kept once read. They follow the activities:
// a change of the activities store's version reads the curves on screen again at once, and the others
// when next asked. The activities store never imports this one.
export const useCurveStore = create<CurveStore>((set, get) => {
  const readsBySport = new Map<Sport, Map<CurveOwner, CurveReads>>()

  const readsOf = (sport: Sport, owner: CurveOwner): CurveReads => {
    const ofSport = readsBySport.get(sport) ?? new Map<CurveOwner, CurveReads>()
    readsBySport.set(sport, ofSport)
    const held = ofSport.get(owner)
    if (held) return held
    const reads: CurveReads = {
      sport,
      owner,
      watchers: 0,
      readAtVersion: null,
      lastRead: Promise.resolve(),
      applyLatest: createLatestWins(),
    }
    ofSport.set(owner, reads)
    return reads
  }

  const setCompanionCurves = (sport: Sport, change: (curves: Map<string, CompanionCurve>) => void) =>
    set(({ companionCurves }) => {
      const curves = new Map(companionCurves[sport])
      change(curves)
      return { companionCurves: { ...companionCurves, [sport]: curves } }
    })

  const publish = ({ sport, owner }: CurveReads, outings: SavedOuting[], ms: number) => {
    if (owner === WALKER) {
      const curve = personalCurve(outings.map(({ measure }) => measure), sportFormulaFactor(sport))
      set((s) => ({ curves: { ...s.curves, [sport]: curve } }))
      logEvent('info', 'recording', 'personal curve read', curveDetail(sport, curve, ms))
      return
    }
    const curve = companionCurve(outings, sportFormulaFactor(sport))
    setCompanionCurves(sport, (curves) => curves.set(owner, curve))
    const walker = selectCurve(sport)(get())
    logEvent('info', 'recording', 'companion curve read', {
      ...curveDetail(sport, curve, ms),
      setThePace: walker !== null && hasSetThePace(curve, walker),
    })
  }

  // Reads the stale ones among one sport's curves in one pass over its outings, one curve after the other,
  // each failing on its own. The walker's comes first, since a companion's line in the log is told against
  // it: when it is already on its way, the companions' wait for it.
  const readStale = (sport: Sport, asked: CurveReads[]) => {
    const { version } = useActivitiesStore.getState()
    const walker = readsOf(sport, WALKER)
    let previousRead = walker.readAtVersion === version ? walker.lastRead : Promise.resolve()
    const stale = asked.filter((reads) => reads.readAtVersion !== version)
    if (stale.length === 0) return
    const outingsOf = savedOutingsReader(sport)
    for (const reads of stale) {
      reads.readAtVersion = version
      reads.lastRead = readCurve(reads, version, outingsOf, previousRead)
      previousRead = reads.lastRead
    }
  }

  const readCurve = async (
    reads: CurveReads,
    version: number,
    outingsOf: ReturnType<typeof savedOutingsReader>,
    previousRead: Promise<void>,
  ): Promise<void> => {
    const { sport, owner } = reads
    let startedAt = 0
    try {
      await reads.applyLatest(
        async (isOvertaken) => {
          await previousRead
          startedAt = performance.now()
          return outingsOf(owner, isOvertaken)
        },
        (outings) => publish(reads, outings, performance.now() - startedAt),
      )
    } catch (error) {
      logEvent('warn', 'recording', `${owner === WALKER ? 'personal' : 'companion'} curve read failed`, {
        errorClass: errorClass(error),
      })
      if (reads.readAtVersion !== version) return
      reads.readAtVersion = null
      // The Personal curve held stays in use; without a companion's, the times are the walker's own.
      if (owner !== WALKER) setCompanionCurves(sport, (curves) => curves.delete(owner))
    }
  }

  useActivitiesStore.subscribe((activities, previous) => {
    if (activities.version === previous.version) return
    for (const [sport, ofSport] of readsBySport) {
      readStale(sport, [...ofSport.values()].filter(({ watchers }) => watchers > 0))
    }
  })

  return {
    curves: {},
    companionCurves: {},
    watch: (sport, company) => {
      const asked = [WALKER, ...companyKeys(company)].map((owner) => readsOf(sport, owner))
      for (const reads of asked) reads.watchers++
      readStale(sport, asked)
      return () => {
        for (const reads of asked) reads.watchers--
      }
    },
  }
})

// The sport's starting curve until a read has found an outing that qualifies; none for a sport without one.
export const selectCurve = (sport: Sport) => (s: CurveStore): PersonalCurve | null => {
  const read = s.curves[sport]
  return read && read.qualified > 0 ? read : startingCurve(sport)
}

// The curves of the company's names that have one: none for a name not read yet or with no qualifying
// outing in the sport. A new array at each call: a component reads it through useShallow.
export const selectCompanionCurves = (sport: Sport, company: readonly string[]) => (s: CurveStore): CompanionCurve[] =>
  companyKeys(company).flatMap((key) => {
    const read = s.companionCurves[sport]?.get(key)
    return read && read.qualified > 0 ? [read] : []
  })

const companyKeys = (company: readonly string[]): string[] => distinctNames(company).map(nameKey)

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

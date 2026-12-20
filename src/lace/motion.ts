import { clamp, mix, smooth } from './easing'
import { stillLace, type LaceFrame } from './frame'
import { laceStroll, STROLL_LENGTH, type Stroll } from './stroll'
import { laceTying } from './tying'
import type { LaceGeometry } from './types'

const PAUSE = 0.3

const evenly = (k: number): number => k

// A gentle first step, so that a run does not begin at full speed.
const runUp = (() => {
  const count = 300
  const walked = [0]
  for (let i = 0; i < count; i++) walked.push(walked[i] + mix(0.3, 1, smooth(clamp((i + 0.5) / count / 0.25))))
  return (k: number): number => {
    const before = Math.min(count - 1, Math.floor(k * count))
    return mix(walked[before], walked[before + 1], k * count - before) / walked[count]
  }
})()

// How fast the lace is tied.
interface Pace {
  // How long the walk takes, in seconds; null for the tying's own length.
  walk: number | null
  walkEase: (k: number) => number
  // How many times faster than in the tying everything after the walk goes.
  speed: number
}

const UNCUT: Pace = { walk: null, walkEase: evenly, speed: 1 }
const AT_A_RUN: Pace = { walk: 0.3, walkEase: runUp, speed: 1.1 }

export interface LaceSequence {
  // The moment the held loops are let go.
  release: number
  // How long the lace takes to be tied, then stands still, then strolls before the stroll starts again.
  length: number
  pause: number
  stroll: number
  at: (seconds: number) => LaceFrame
}

// The lace tied, still for a moment, then strolling without end. All times are in seconds.
function laceSequence(geometry: LaceGeometry, { walk: ownWalk, walkEase, speed }: Pace): LaceSequence {
  const tying = laceTying(geometry)
  const still = stillLace(geometry)
  const { start, whole, release } = tying
  // The walk, the bow, the hold and the settling: the moments of the tying each shows, and its length.
  const phases = [
    { from: 0, to: start, lasts: ownWalk ?? start, ease: walkEase },
    { from: start, to: whole, lasts: (whole - start) / speed, ease: evenly },
    { from: whole, to: release, lasts: (release - whole) / speed, ease: evenly },
    { from: release, to: tying.length, lasts: (tying.length - release) / speed, ease: evenly },
  ]
  const [walk, bow, hold, settling] = phases.map(({ lasts }) => lasts)
  const length = walk + bow + hold + settling

  const tied = (seconds: number): LaceFrame => {
    let left = Math.max(0, seconds)
    let phase = 0
    while (phase < phases.length - 1 && left >= phases[phase].lasts) left -= phases[phase++].lasts
    const { from, to, lasts, ease } = phases[phase]
    return tying.at(mix(from, to, ease(clamp(left / lasts))))
  }

  let stroll: Stroll | undefined
  const at = (seconds: number): LaceFrame => {
    if (seconds < length) return tied(seconds)
    if (seconds < length + PAUSE) return still
    stroll ??= laceStroll(geometry)
    return stroll((seconds - length - PAUSE) % STROLL_LENGTH)
  }
  return { release: walk + bow + hold, length, pause: PAUSE, stroll: STROLL_LENGTH, at }
}

// What the splash plays: the launch animation, then the stroll. The fade waits for its release.
export const launchSequence = (geometry: LaceGeometry): LaceSequence => laceSequence(geometry, AT_A_RUN)

// What a loading screen plays: the loading lace.
export const loadingSequence = (geometry: LaceGeometry): LaceSequence => laceSequence(geometry, UNCUT)

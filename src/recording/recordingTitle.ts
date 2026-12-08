import { sportInfo, type Sport } from '../sport/sport'

// The recording card's title line: the sport's title form, the word set in the accent colour, then
// the trail it follows, if any.
export function recordingTitle(sport: Sport, trailName: string | null): { word: string; rest: string | null } {
  return { word: sportInfo(sport).titleForm, rest: trailName ? `along ${trailName}` : null }
}

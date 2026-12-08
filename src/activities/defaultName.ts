import { sportInfo, type Sport } from '../sport/sport'
import { formatActivityDate } from './format'

// The name a saved activity is offered: the sport along the linked trail, or on the start date when
// there is no trail or its name is empty.
function defaultActivityName(sport: Sport, trailName: string | null, startedAt: number): string {
  const name = sportInfo(sport).name
  return trailName ? `${name} along ${trailName}` : `${name} on ${formatActivityDate(startedAt)}`
}

// The save form's name: what the user typed, once they typed anything, even back to nothing; until
// then the default name of the sport chosen, so it follows a change of sport.
export function saveFormName(typed: string | null, sport: Sport, trailName: string | null, startedAt: number): string {
  return typed ?? defaultActivityName(sport, trailName, startedAt)
}

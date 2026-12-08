// Tobler's hiking speed (Tobler, 1993) in km/h at `grade`: the fastest walk is a slight descent, and
// both climbs and steep descents slow it.
function toblerKmh(grade: number): number {
  return 6 * Math.exp(-3.5 * Math.abs(grade + 0.05))
}

const TOBLER_FLAT_KMH = toblerKmh(0)

// The time ratio to Tobler's of going `kmh` on the flat.
export function factorOfFlatKmh(kmh: number): number {
  return TOBLER_FLAT_KMH / kmh
}

// Seconds to walk `meters` at `grade`, at Tobler's hiking speed.
export function toblerSeconds(meters: number, grade: number): number {
  return (meters / 1000 / toblerKmh(grade)) * 3600
}

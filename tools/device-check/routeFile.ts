import { readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { evidenceDir } from './evidence'
import { buildRoute } from './geometry'
import { gpxTitle, writeGpx } from './gpx'
import { DEFAULT_ROUTE_START, gpxFileName, parseStretches, routePoints, type RouteStart } from './routeSpec'

export function writeRoute(name: string, stretches: string[], start: Partial<RouteStart>): string {
  const points = routePoints(parseStretches(stretches), { ...DEFAULT_ROUTE_START, ...start })
  const length = buildRoute(points).length
  const path = join(evidenceDir(), gpxFileName(name))
  writeFileSync(path, writeGpx(name, points))
  return `${path}\n${Math.round(length)} m, ${points.length} points, named "${name}"`
}

// The name an import of the GPX at this path gives its trail.
export const importName = (path: string) => gpxTitle(readFileSync(path, 'utf8'), basename(path).replace(/\.[^.]+$/, ''))

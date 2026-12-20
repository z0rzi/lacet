import { polyline, type Point } from '../../src/lace/polyline'
import type { LaceGeometry, LacePaths } from '../../src/lace/types'

const PLACEMENT = /^translate\((\S+) (\S+)\) scale\((\S+)\) translate\((\S+) (\S+)\)$/

function refuse(what: string): never {
  throw new Error(`The lace's drawing cannot be read: ${what}`)
}

function attribute(element: string, name: string): string {
  return new RegExp(`\\s${name}="([^"]*)"`).exec(element)?.[1] ?? refuse(`no ${name} on ${element}`)
}

function elements(svg: string, tag: string, count: number): string[] {
  const found = svg.match(new RegExp(`<${tag}\\b[^>]*>`, 'g')) ?? []
  return found.length === count ? found : refuse(`${found.length} <${tag}> where ${count} are expected`)
}

// A path's strokes, one per "move to".
function strokes(path: string, count: number): string[] {
  const found = attribute(path, 'd').split(/(?=M)/).map((stroke) => stroke.trim())
  return found.length === count ? found : refuse(`${found.length} strokes where ${count} are expected`)
}

// The strokes are told apart by their order in the file; their ends say whether the order still holds.
function checkStrokes(paths: LacePaths): void {
  const knot: Point = [0, 0]
  const line = (name: keyof LacePaths) => polyline(paths[name])
  const startsAt = (name: keyof LacePaths, point: Point | undefined) => {
    const [x, y] = line(name)[0]
    if (x !== point?.[0] || y !== point[1]) refuse(`${name} does not start where it should`)
  }
  for (const name of ['rightLoop', 'leftLoop', 'shortEnd', 'tail'] as const) startsAt(name, knot)
  startsAt('shortTip', line('shortEnd').at(-1))
  startsAt('tailTip', line('tail').at(-1))
  if (line('rightLoop').some(([x]) => x < -1) || line('leftLoop').some(([x]) => x > 1)) refuse('a loop is not on its side of the knot')
}

export function readDrawing(svg: string): LaceGeometry {
  const [background] = elements(svg, 'rect', 1)
  const [group] = elements(svg, 'g', 1)
  const [tips, lace] = elements(svg, 'path', 2)
  const [knot] = elements(svg, 'circle', 1)
  const [shortTip, tailTip] = strokes(tips, 2)
  const [rightLoop, leftLoop, shortEnd, tail] = strokes(lace, 4)
  const paths = { rightLoop, leftLoop, shortEnd, tail, shortTip, tailTip }
  checkStrokes(paths)
  const colors = { lace: attribute(lace, 'stroke'), tips: attribute(tips, 'stroke'), background: attribute(background, 'fill') }
  if (attribute(knot, 'fill') !== colors.lace) refuse('the knot is not the colour of the lace')
  const placement = PLACEMENT.exec(attribute(group, 'transform'))?.slice(1).map(Number) ?? refuse('its group is not placed as expected')
  const [x, y, scale, dx, dy] = placement
  return {
    frame: Number(attribute(background, 'width')),
    knotX: Number((x + scale * dx).toFixed(3)),
    knotY: Number((y + scale * dy).toFixed(3)),
    scale,
    laceWidth: Number(attribute(lace, 'stroke-width')),
    tipWidth: Number(attribute(tips, 'stroke-width')),
    knotRadius: Number(attribute(knot, 'r')),
    paths,
    colors,
  }
}

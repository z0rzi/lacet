import { writeGpx } from '../gpx'
import { stagedFiles, stagedPath, stagedReport } from '../stagedGpx'

const POINTS = [
  { lat: 43.6045, lng: 1.4442, ele: 150 },
  { lat: 43.6054, lng: 1.4442, ele: 152 },
]

describe('stagedPath', () => {
  it("puts the GPX in the shared Download folder, named after its DEVCHECK title", () => {
    expect(stagedPath(writeGpx('DEVCHECK climb, then flat', POINTS))).toBe('/sdcard/Download/DEVCHECK-climb-then-flat.gpx')
  })

  it('refuses a GPX with no title, which the picker would name after the staged file, a name cleanup does not find', () => {
    expect(() => stagedPath(writeGpx('', POINTS))).toThrow('the GPX has no title: the import would name the trail after the file, not DEVCHECK <name>')
  })

  it.each([
    ['a title without the prefix', writeGpx('Col de la Croix', POINTS), 'Col de la Croix'],
    ['the prefix and nothing after it', writeGpx('DEVCHECK ', POINTS), 'DEVCHECK'],
    ['the prefix without its space', writeGpx('DEVCHECK-climb', POINTS), 'DEVCHECK-climb'],
  ])('refuses %s, naming the trail the import would make', (_, xml, title) => {
    expect(() => stagedPath(xml)).toThrow(`the trail would be named "${title}": only a GPX titled DEVCHECK is staged`)
  })

  it('refuses a title that would name a file cleanup does not find', () => {
    expect(() => stagedPath(writeGpx('DEVCHECK !!', POINTS))).toThrow('the title "DEVCHECK !!" holds no letter or digit after DEVCHECK to name the file by')
  })

  it('refuses a file that is not a GPX', () => {
    expect(() => stagedPath('<kml></kml>')).toThrow('not a GPX file')
  })
})

describe('stagedFiles', () => {
  const listing = ['DEVCHECK-climb.gpx', 'owner-file-2.gpx', 'devcheck-climb.gpx', 'DEVCHECK-notes.txt', 'DEVCHECK climb.gpx', 'DEVCHECK-flat-2.gpx', ''].join('\n')

  it('picks from the Download folder the files stage-gpx puts there, and only them', () => {
    expect(stagedFiles(listing)).toEqual(['DEVCHECK-climb.gpx', 'DEVCHECK-flat-2.gpx'])
  })

  it('reads a listing with carriage returns as adb may give it', () => {
    expect(stagedFiles('DEVCHECK-climb.gpx\r\nowner.gpx\r\n')).toEqual(['DEVCHECK-climb.gpx'])
  })

  it('finds none in an empty folder', () => {
    expect(stagedFiles('')).toEqual([])
  })
})

describe('stagedReport', () => {
  const climb = 'DEVCHECK-climb.gpx'
  const flat = 'DEVCHECK-flat.gpx'

  it('lists every staged file cleanup deleted', () => {
    expect(stagedReport([climb, flat], [])).toEqual({ report: 'staged GPX deleted 2: DEVCHECK-climb.gpx, DEVCHECK-flat.gpx', complete: true })
  })

  it('says when there was none', () => {
    expect(stagedReport([], [])).toEqual({ report: 'staged GPX deleted 0', complete: true })
  })

  it('names a staged file still there after the delete', () => {
    expect(stagedReport([climb, flat], [flat])).toEqual({
      report: 'staged GPX deleted 1: DEVCHECK-climb.gpx\ncould not delete from shared storage:\n  DEVCHECK-flat.gpx',
      complete: false,
    })
  })
})

import { stagedFiles, stagedPath, stagedReport } from '../stagedGpx'

describe('stagedPath', () => {
  it('puts the GPX in the shared Download folder, named after its title, with the prefix release finds it by', () => {
    expect(stagedPath('Col de la Croix, then flat')).toBe('/sdcard/Download/DEVCHECK-route-Col-de-la-Croix-then-flat.gpx')
  })

  it.each(['Col de la Croix', 'DEVCHECK climb', 'climb-2', '  (x)  ', 'Crête à Zoé', '山'])('names %j as release finds it', (title) => {
    const name = stagedPath(title).replace('/sdcard/Download/', '')
    expect(stagedFiles(`holidays.gpx\n${name}\n`)).toEqual([name])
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

  it('lists every staged file release deleted', () => {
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

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isPhoneLost } from '../adbErrors'
import { nextShotNumber, shotBase, slug } from '../evidence'
import { OWNERS_BUTTON, tapTarget, targetAtCap } from '../tapTarget'
import { parseUiDump } from '../uiDump'
import { nextFixAt } from '../walkPlan'

describe('isPhoneLost', () => {
  it.each([
    'adb: no devices/emulators found',
    'error: no devices/emulators found',
    "adb: device 'SWWC4HEIYHZPQWZX' not found",
    'adb: device offline',
    'error: device unauthorized.',
  ])('reads "%s" as the phone gone', (stderr) => {
    expect(isPhoneLost({ timedOut: false, stderr })).toBe(true)
  })

  it('reads a timeout as the phone gone', () => {
    expect(isPhoneLost({ timedOut: true, stderr: '' })).toBe(true)
  })

  it('leaves a failing command on a present phone alone', () => {
    expect(isPhoneLost({ timedOut: false, stderr: 'Error: Activity class does not exist.' })).toBe(false)
  })
})

describe('evidence numbering', () => {
  it('numbers the next shot after the highest one in the folder', () => {
    expect(nextShotNumber([])).toBe(1)
    expect(nextShotNumber(['01-map.png', '01-map.half.png', '01-map.xml', '07-sheet.png', 'DEVCHECK-climb.gpx'])).toBe(8)
  })

  it('names files NN-name, with the name made safe', () => {
    expect(shotBase(3, 'map start')).toBe('03-map-start')
    expect(shotBase(12, 'sheet/open')).toBe('12-sheet-open')
    expect(shotBase(4, 'v1.2 map')).toBe('04-v1-2-map')
  })

  it('makes one slug of any name', () => {
    expect(slug('DEVCHECK climb, then flat!')).toBe('DEVCHECK-climb-then-flat')
  })
})

describe('nextFixAt', () => {
  it('spaces fixes a second apart from the start of each send', () => {
    expect(nextFixAt(10_000, 10_120)).toBe(11_000)
  })

  it('waits a full second after a slow send, so a recovered phone gets no burst', () => {
    expect(nextFixAt(10_000, 190_000)).toBe(191_000)
  })
})

describe('tapTarget', () => {
  const read = (name: string) => parseUiDump(readFileSync(join(__dirname, '..', 'fixtures', name), 'utf8'))
  const idle = read('ui-map.xml')
  const PAUSE = 'Pause recording (press and hold)'
  const still = (label: string, nodes: ReturnType<typeof read>) => tapTarget(label, nodes, nodes)

  it('takes the bounds once two reads agree on them', () => {
    expect(tapTarget('Start recording', idle, null)).toBeNull()
    expect(still('Start recording', idle)).toEqual({ kind: 'still', bounds: { left: 41, top: 1966, right: 163, bottom: 2089 } })
  })

  it('waits while the target moves', () => {
    expect(tapTarget(PAUSE, read('server-recording-card-open.xml'), read('server-recording-card-closed.xml'))).toBeNull()
  })

  it('lists the labels seen when the screen settled without the target', () => {
    const target = still('Resume recording', idle)
    expect(target?.kind).toBe('missing')
    expect(target?.kind === 'missing' && target.reason).toContain('Start recording')
  })

  it('waits for a target missing from a screen still changing', () => {
    expect(tapTarget('Resume recording', idle, read('server-recording-card-closed.xml'))).toBeNull()
  })

  it('refuses a target still moving at the cap, and names a missing one', () => {
    expect(targetAtCap(PAUSE, 2, { read: read('server-recording-card-open.xml'), last: '' })).toBe(`"${PAUSE}" still moving after 2 s: not tapped`)
    expect(targetAtCap('Resume recording', 2, { read: idle, last: 'labels seen: Start recording' })).toBe('no "Resume recording" on screen after 2 s; labels seen: Start recording')
  })

  it.each([
    ['open', 'server-recording-card-open.xml'],
    ['closed', 'server-recording-card-closed.xml'],
  ])('finds every control of the recording screen by its label, the map card %s', (_, fixture) => {
    const recording = read(fixture)
    expect(still(PAUSE, recording)?.kind).toBe('still')
    expect(still('Open map layers', recording)?.kind).toBe('still')
    expect(still('Resume recording', recording)?.kind).toBe('missing')
  })

  it('finds the pause button where the map card puts it', () => {
    const at = (fixture: string) => {
      const target = still(PAUSE, read(fixture))
      return target?.kind === 'still' ? target.bounds.top : null
    }
    expect(at('server-recording-card-open.xml')).toBeLessThan(at('server-recording-card-closed.xml')!)
  })
})

describe('tapTarget on a delete, merge or rename confirmation', () => {
  const read = (name: string) => readFileSync(join(__dirname, '..', 'fixtures', name), 'utf8')
  const still = (label: string, xml: string) => tapTarget(label, parseUiDump(xml), parseUiDump(xml))

  const CONFIRM = { kind: 'still', bounds: { left: 780, top: 1280, right: 980, bottom: 1380 } }

  it('taps the button that confirms a delete or a merge, whatever the dialog names', () => {
    const dialog = read('ui-delete-trail-dialog.xml')
    expect(still('DELETE', dialog)).toEqual(CONFIRM)
    expect(still('DELETE', dialog.replace('DEVCHECK climb', 'Col de la Croix'))).toEqual(CONFIRM)
    expect(still('MERGE', dialog.replace('text="Delete trail"', 'text="Merge companion"').replace(/DELETE/g, 'MERGE').replace('DEVCHECK climb', 'Ana'))).toEqual(CONFIRM)
  })

  it('taps Rename whatever the name quoted and the name given', () => {
    const sheet = read('server-rename-companion-sheet.xml').replace(/DEVCHECK Zed/g, 'Ana')
    expect(still('Rename', sheet)).toEqual({ kind: 'still', bounds: { left: 48, top: 1379, right: 1032, bottom: 1534 } })
  })
})

describe("tapTarget under the check copy's tag", () => {
  const node = (attributes: string, bounds: string) => `<android.view.View ${attributes} bounds="${bounds}" />`
  const tag = [
    node('text="Check copy"', '[330,90][540,168]'),
    node('content-desc="Back to my data"', '[540,90][870,168]'),
    '<android.widget.TextView text="Back to my data" content-desc="" bounds="[560,102][850,156]" />',
  ]
  const still = (label: string, ...screen: string[]) => {
    const nodes = parseUiDump([...screen, ...tag].join('\n'))
    return tapTarget(label, nodes, nodes)
  }
  const REFUSED = expect.stringContaining("\"Back to my data\" is the owner's")

  it('refuses the button that takes the owner back to their data', () => {
    expect(still('Back to my data')).toEqual({ kind: 'refused', reason: REFUSED })
  })

  it('refuses a target whose middle lies under that button, which would take the touch', () => {
    expect(still('Trail A', node('content-desc="Trail A"', '[500,100][800,140]'))).toEqual({ kind: 'refused', reason: REFUSED })
  })

  it('taps a target beside it, and the rest of the tag', () => {
    expect(still('Back', node('content-desc="Back"', '[18,90][150,222]'))?.kind).toBe('still')
    expect(still('Check copy')?.kind).toBe('still')
  })

  it('names the button as the app does', () => {
    expect(readFileSync(join(__dirname, '..', '..', '..', 'src', 'checkHooks', 'CheckCopyTag.tsx'), 'utf8')).toContain(`>${OWNERS_BUTTON}</Text>`)
  })
})

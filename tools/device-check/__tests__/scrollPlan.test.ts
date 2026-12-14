import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { scrollSwipe } from '../scrollPlan'
import { parseUiDump } from '../uiDump'

// The debug log while recording: a banner and the area chips above it, the list from y 876 down.
const debugLog = parseUiDump(readFileSync(join(__dirname, '..', 'fixtures', 'server-debug-log-recording.xml'), 'utf8'))

const screenHighList = parseUiDump(
  '<hierarchy><node scrollable="false" class="android.widget.FrameLayout" bounds="[0,0][1080,2400]">' +
    '<node scrollable="true" class="android.widget.ScrollView" bounds="[0,0][1080,2400]" /></node></hierarchy>',
)

describe('scrollSwipe', () => {
  it('drags up the middle of the list, from 70 % to 35 % of its height, to bring the rows below', () => {
    expect(scrollSwipe(screenHighList, 'down', null)).toEqual({ x: 540, from: 1680, to: 840, ms: 600 })
  })

  it('drags the same stretch down to bring the rows above', () => {
    expect(scrollSwipe(screenHighList, 'up', null)).toEqual({ x: 540, from: 840, to: 1680, ms: 600 })
  })

  it('drags inside a list that starts below a header, both ways', () => {
    expect(scrollSwipe(debugLog, 'up', null)).toEqual({ x: 540, from: 1409, to: 1943, ms: 600 })
    expect(scrollSwipe(debugLog, 'down', null)).toEqual({ x: 540, from: 1943, to: 1409, ms: 600 })
  })

  it('has no drag for a screen where nothing scrolls, such as an empty list', () => {
    expect(scrollSwipe(parseUiDump('<hierarchy><node class="android.view.View" bounds="[0,0][1080,2400]" /></hierarchy>'), 'down', null)).toBeNull()
  })
})

describe('scrollSwipe with the keyboard open', () => {
  const keyboard = (top: number) => ({ left: 0, top, right: 1080, bottom: 2400 })
  const lists = (...bounds: string[]) =>
    parseUiDump(`<hierarchy>${bounds.map((b) => `<node scrollable="true" class="android.widget.ScrollView" bounds="${b}" />`).join('')}</hierarchy>`)
  // The save form, whose bounds run on under the keyboard.
  const saveForm = lists('[0,282][1080,2400]')

  it('drags inside the part of the list above it, both ways', () => {
    expect(scrollSwipe(saveForm, 'down', keyboard(1618))).toEqual({ x: 540, from: 1217, to: 750, ms: 600 })
    expect(scrollSwipe(saveForm, 'up', keyboard(1618))).toEqual({ x: 540, from: 750, to: 1217, ms: 600 })
  })

  it('leaves a list that ends above it as it is', () => {
    const above = lists('[0,400][1080,1400]')
    expect(scrollSwipe(above, 'down', keyboard(1618))).toEqual(scrollSwipe(above, 'down', null))
  })

  it('takes the list with the most room above it', () => {
    const behindAndAbove = lists('[0,1500][1080,2400]', '[0,300][1080,1000]')
    expect(scrollSwipe(behindAndAbove, 'down', keyboard(1618))).toEqual({ x: 540, from: 790, to: 545, ms: 600 })
  })

  it('refuses, naming it, when the list is under it or too short above it to drag', () => {
    expect(() => scrollSwipe(lists('[0,1700][1080,2400]'), 'down', keyboard(1618))).toThrow('the keyboard')
    expect(() => scrollSwipe(lists('[0,1500][1080,2400]'), 'down', keyboard(1618))).toThrow('the keyboard')
  })

  it('still has no drag when nothing scrolls', () => {
    expect(scrollSwipe(lists(), 'down', keyboard(1618))).toBeNull()
  })
})

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { enterScript, refuseWithoutField, typingScript } from '../typing'
import { parseUiDump } from '../uiDump'

const fixture = (name: string) => readFileSync(join(__dirname, '..', 'fixtures', name), 'utf8')

// The focus written onto the first node whose tag holds the marker, in a fixture taken with none.
function focusedOn(name: string, marker: string) {
  const xml = fixture(name)
  const at = xml.indexOf(marker)
  if (at === -1) throw new Error(`${marker} is not in ${name}`)
  const tag = xml.indexOf('focused="false"', xml.lastIndexOf('<', at))
  return parseUiDump(`${xml.slice(0, tag)}focused="true"${xml.slice(tag + 'focused="false"'.length)}`)
}

describe('typingScript', () => {
  it('types a text with spaces as one argument, the spaces kept', () => {
    expect(typingScript('DEVCHECK ridge walk')).toBe("input text 'DEVCHECK ridge walk'")
  })

  it("hands quotes and the phone shell's own characters through as they are", () => {
    expect(typingScript(`it's a "loop" $HOME \`x\` \\ ; & | * ~`)).toBe(`input text 'it'\\''s a "loop" $HOME \`x\` \\ ; & | * ~'`)
  })

  it('types a literal %s in two calls, since one call reads %s as a space', () => {
    expect(typingScript('50%sure')).toBe("input text '50%' && input text 'sure'")
    expect(typingScript('%%s')).toBe("input text '%%' && input text 's'")
  })

  it('types a % before any other character in one call', () => {
    expect(typingScript('100% up, 5%ish')).toBe("input text '100% up, 5%ish'")
  })

  it('refuses a character the phone cannot type, naming it', () => {
    expect(() => typingScript('DEVCHECK café')).toThrow('cannot type "é" (U+00E9)')
    expect(() => typingScript('summit 🏔')).toThrow('cannot type "🏔" (U+1F3D4)')
  })

  it('refuses a control character, which is a key and not text', () => {
    expect(() => typingScript('two\nlines')).toThrow('cannot type U+000A')
    expect(() => typingScript('a\tb')).toThrow('cannot type U+0009')
  })

  it('refuses an empty text', () => {
    expect(() => typingScript('')).toThrow('nothing to type')
  })
})

describe('refuseWithoutField', () => {
  it('refuses when nothing has focus', () => {
    expect(() => refuseWithoutField(parseUiDump(fixture('server-map-idle.xml')))).toThrow('nothing has focus: tap a field first')
  })

  it('refuses a focused control that is not a field, naming it by its label', () => {
    const startFocused = focusedOn('server-map-idle.xml', 'content-desc="Start recording"')
    expect(() => refuseWithoutField(startFocused)).toThrow('focus is on "Start recording", not a text field: tap a field first')
  })

  it('names a focused control with no label by its class', () => {
    const rootFocused = focusedOn('server-map-idle.xml', 'class="android.widget.FrameLayout"')
    expect(() => refuseWithoutField(rootFocused)).toThrow('focus is on android.widget.FrameLayout, not a text field: tap a field first')
  })

  it('lets a focused text field be typed into', () => {
    const descriptionFocused = focusedOn('ui-save-activity.xml', 'text="Optional"')
    expect(() => refuseWithoutField(descriptionFocused)).not.toThrow()
  })
})

describe('enterScript', () => {
  it('presses Enter in the focused text field, as the rename sheet was read with its box focused', () => {
    expect(enterScript(parseUiDump(fixture('server-rename-companion-sheet.xml')))).toBe('input keyevent KEYCODE_ENTER')
  })

  it('refuses, sending no key, when nothing has focus', () => {
    expect(() => enterScript(parseUiDump(fixture('server-map-idle.xml')))).toThrow('nothing has focus: tap a field first')
  })

  it('refuses a focused control that is not a field, naming it', () => {
    const startFocused = focusedOn('server-map-idle.xml', 'content-desc="Start recording"')
    expect(() => enterScript(startFocused)).toThrow('focus is on "Start recording", not a text field: tap a field first')
  })
})

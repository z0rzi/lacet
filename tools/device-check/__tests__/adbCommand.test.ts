import { hostProcesses } from '../processes'
import { sentIn, standInPhone, type StandInPhone } from './support/standInPhone'

const ECHO = `  for arg in "$@"; do printf '[%s]\\n' "$arg"; done
  echo 'adb: said on stderr' >&2
  exit 7`

let phone: StandInPhone

const reserve = () => phone.reserve()

afterEach(() => phone.remove())

describe('devcheck adb', () => {
  it("hands adb its arguments unchanged, and gives adb's output and exit code", async () => {
    phone = standInPhone(ECHO)
    const code = await reserve()
    const { code: exitCode, stdout, stderr } = await phone.outcome(['--as', code, 'adb', '-d', 'shell', "am start --es name 'Col  du \"Pré\"'", '', '--', '--as', '$HOME *', '-h'])
    expect(stdout).toBe(`[-d]\n[shell]\n[am start --es name 'Col  du "Pré"']\n[]\n[--]\n[--as]\n[$HOME *]\n[-h]\n`)
    expect(stderr).toContain('adb: said on stderr\n')
    expect(exitCode).toBe(7)
  }, 30_000)

  it('sends nothing without a valid code, and is refused as every command is', async () => {
    phone = standInPhone(ECHO)
    const line = ['shell', 'am', 'crash', 'com.zorzi.onfootrn']
    await reserve()
    const before = phone.calls().length
    for (const code of [[], ['--as', 'zz']]) {
      const raw = await phone.outcome([...code, 'adb', ...line])
      expect(raw).toEqual(await phone.outcome([...code, 'labels']))
      expect(raw).toMatchObject({ code: 1, stdout: '' })
    }
    expect(sentIn(phone.calls().slice(before))).toEqual([])
  }, 30_000)

  it('stops its adb when it is stopped', async () => {
    phone = standInPhone('  echo "$$"; exec sleep 600')
    const { child, line, exitCode } = phone.devcheck(['--as', await reserve(), 'adb', 'logcat'])
    const adb = Number(await line())
    expect(hostProcesses.started(adb)).not.toBeNull()
    child.kill()
    expect(await exitCode).toBe(128)
    expect(hostProcesses.started(adb)).toBeNull()
  }, 30_000)
})

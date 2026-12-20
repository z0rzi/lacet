import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { onlyOnCopy, outcomeOnCopy, publishedSideIn, readSideCommand, SIDE_FILE } from '../publishedSide'

const COPY = '{"side":"copy","since":1,"recording":false,"ownerTookBackAt":null}'
const NOW_S = 1_787_400_600
const printed = (written: string, installed: string, text = COPY, now = String(NOW_S)) => `written=${written}\nnow=${now}\n${text}\ninstalled=    lastUpdateTime=${installed}\n`

describe('the side the app publishes, as the phone prints it', () => {
  it('is what the file says when the app wrote it after its last install', () => {
    expect(publishedSideIn(printed('2026-12-19 10:00:01', '2026-12-19 10:00:00'))).toEqual({ side: 'copy', since: 1, recording: false, ownerTookBack: null })
  })

  it.each([
    ['before it', '2026-12-19 10:00:00', '2026-12-19 10:00:01'],
    ['on an earlier day, at a later hour', '2026-12-18 23:00:00', '2026-12-19 10:00:00'],
    ['within the same second', '2026-12-19 10:00:00', '2026-12-19 10:00:00'],
  ])('is nothing when the file was written %s: another build wrote it', (_, written, installed) => {
    expect(publishedSideIn(printed(written, installed))).toBeNull()
  })

  it('is nothing when there is no file', () => {
    expect(publishedSideIn('nothing published\n')).toBeNull()
  })

  it.each([
    ['the file is cut', printed('2026-12-19 10:00:01', '2026-12-19 10:00:00', '{"side":"own'), 'the side it publishes is cut'],
    ['the file is empty', printed('2026-12-19 10:00:01', '2026-12-19 10:00:00', ''), 'the side it publishes is cut'],
    ["the file's time is missing", printed('', '2026-12-19 10:00:00'), 'the phone does not say when the side was published'],
    ["the file's time is no time", printed('Sat Dec 19', '2026-12-19 10:00:00'), 'the phone does not say when the side was published'],
    ["the install's time is missing", `written=2026-12-19 10:00:01\nnow=${NOW_S}\n${COPY}\ninstalled=\n`, 'the phone does not say when On Foot was installed'],
    ["the phone's time is missing", printed('2026-12-19 10:00:01', '2026-12-19 10:00:00', COPY, ''), 'the phone does not say what time it is'],
    ['nothing was printed', '', 'the side it publishes is cut'],
  ])('cannot be read when %s, and says why', (_, output, unreadable) => {
    expect(publishedSideIn(output)).toEqual({ unreadable })
  })
})

describe('when the owner took the phone back, as the phone prints it', () => {
  const tookBack = (at: unknown) => {
    const published = publishedSideIn(printed('2026-12-19 10:00:01', '2026-12-19 10:00:00', JSON.stringify({ side: 'owner', since: 1, recording: false, ownerTookBackAt: at })))
    return published !== null && 'side' in published ? published.ownerTookBack : published
  }
  const NOW = NOW_S * 1000

  it("is a time of the phone's clock, and for how long by that clock", () => {
    expect(tookBack(NOW - 240_000)).toEqual({ at: NOW - 240_000, ago: 240_000 })
  })

  it('is now when it is later within the second the phone prints', () => {
    expect(tookBack(NOW + 900)).toEqual({ at: NOW + 900, ago: 0 })
  })

  it.each([
    ['never', null],
    ['at a time still to come, as a clock set right since left it', NOW + 3_600_000],
    ['at no time', 'noon'],
  ])('is not known when they did %s', (_, at) => {
    expect(tookBack(at)).toBeNull()
  })
})

// The phone's line run by this computer's shell, with `dumpsys` standing for the phone's.
describe('the shell line that reads it', () => {
  const dir = mkdtempSync(join(tmpdir(), 'devcheck-side-'))
  const file = join(dir, SIDE_FILE)
  mkdirSync(dirname(file), { recursive: true })
  mkdirSync(join(dir, 'bin'))
  afterAll(() => rmSync(dir, { recursive: true, force: true }))

  const installed = (script: string) => writeFileSync(join(dir, 'bin', 'dumpsys'), `#!/bin/sh\n${script}\n`, { mode: 0o755 })
  const published = (text: string, at: Date) => {
    writeFileSync(file, text)
    utimesSync(file, at, at)
  }
  const read = () => {
    const run = spawnSync('sh', ['-c', readSideCommand.replaceAll('/sdcard', `${dir}/sdcard`)], { env: { ...process.env, PATH: `${join(dir, 'bin')}:${process.env.PATH}` }, encoding: 'utf8' })
    expect(run.status).toBe(0)
    return publishedSideIn(run.stdout)
  }
  const INSTALLED = `echo "    firstInstallTime=2026-01-01 00:00:00"; echo "    lastUpdateTime=2026-12-19 10:00:00"`

  it('gives the file, its time and the install of On Foot in one go', () => {
    expect(readSideCommand).not.toContain('\n')
    installed(`[ "$*" = 'package com.zorzi.onfootrn' ] || exit 1; ${INSTALLED}`)
    expect(read()).toBeNull()
    published(COPY, new Date(2026, 11, 19, 10, 0, 1))
    expect(read()).toEqual({ side: 'copy', since: 1, recording: false, ownerTookBack: null })
    published(COPY, new Date(2026, 11, 19, 9, 59, 59))
    expect(read()).toBeNull()
  })

  describe('of commands sent only while the app is on the copy', () => {
    const acts = join(dir, 'acts')
    const act = (what: string) => `echo ${what} >> ${acts}`
    const leave = `echo '{"side":"owner"}' > '${SIDE_FILE}'`
    // What was done, and what the line says of it.
    const run = (parts = [act('one'), act('two')]) => {
      rmSync(acts, { force: true })
      const { status, stdout } = spawnSync('sh', ['-c', onlyOnCopy(parts, act('put right')).replaceAll('/sdcard', `${dir}/sdcard`)], { encoding: 'utf8' })
      return { status, acts: existsSync(acts) ? readFileSync(acts, 'utf8').trim().split('\n') : [], outcome: outcomeOnCopy(stdout) }
    }
    const NOW = new Date()

    it('sends every part while the app publishes the copy', () => {
      published(COPY, NOW)
      expect(run()).toEqual({ status: 0, acts: ['one', 'two'], outcome: 'sent' })
    })

    it.each([
      ["publishes the owner's data", COPY.replace('"copy"', '"owner"')],
      ['has its side cut', '{"side":"co'],
    ])('sends nothing when the app %s', (_, text) => {
      published(text, NOW)
      expect(run()).toEqual({ status: 0, acts: [], outcome: 'not sent' })
    })

    it('sends nothing with no side published', () => {
      rmSync(file, { force: true })
      expect(run()).toEqual({ status: 0, acts: [], outcome: 'not sent' })
    })

    it('sends no part after the app left the copy, and puts right what was sent', () => {
      published(COPY, NOW)
      expect(run([`${act('one')}; ${leave}`, act('two'), act('three')])).toEqual({ status: 0, acts: ['one', 'put right'], outcome: 'cut short' })
    })

    it('ends as the part that fails, with none sent after it', () => {
      published(COPY, NOW)
      expect(run([act('one'), '(exit 7)', act('three')])).toEqual({ status: 7, acts: ['one'], outcome: 'sent' })
    })
  })

  it('still ends well when the install cannot be read', () => {
    published(COPY, new Date(2026, 11, 19, 10, 0, 1))
    installed(`echo "Can't find service: package" >&2; exit 1`)
    expect(read()).toEqual({ unreadable: 'the phone does not say when On Foot was installed' })
  })
})

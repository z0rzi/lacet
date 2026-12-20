jest.mock('../hookData', () => ({ hookData: jest.fn(async () => ({ sessionId: 42, activityId: 31 })) }))

import { UsageError } from '../commandArgs'
import { needOf, parseCommand, readCode, REGISTRY, runCommand, startsTheRecorder } from '../commandLine'
import { hookData } from '../hookData'
import { USAGE } from '../usageText'

describe('startsTheRecorder', () => {
  it.each([['build-has', 'OnFootLog'], ['labels'], ['log'], ['adb', 'shell', 'ls'], ['walk', 'to', 'end', '--pace', 'walk']])(
    'starts it for %s, which reaches the phone',
    (...argv) => {
      expect(startsTheRecorder(parseCommand(argv))).toBe(true)
    },
  )

  it.each([['route', 'flat', '200'], ['walk', 'status'], ['walk', 'stop'], ['reserve'], ['queue'], ['release'], ['build'], ['recover']])(
    'leaves it alone for %s, which writes a file, reserves, runs with no reservation, stops the recorder, ends a walk or builds',
    (...argv) => {
      expect(startsTheRecorder(parseCommand(argv))).toBe(false)
    },
  )
})

describe('what a command needs', () => {
  it('is the reservation for every command that uses the phone, reads included', () => {
    expect(needOf(parseCommand(['labels']))).toBe('reservation')
    expect(needOf(parseCommand(['walk', 'status']))).toBe('reservation')
    expect(needOf(parseCommand(['build']))).toBe('reservation')
    expect(needOf(parseCommand(['release']))).toBe('reservation')
  })

  it('is the copy too for those that drive the app, write to it or move the position', () => {
    expect(needOf(parseCommand(['tap', 'Save']))).toBe('copy')
    expect(needOf(parseCommand(['walk', 'to', 'end']))).toBe('copy')
    expect(needOf(parseCommand(['record', 'pause']))).toBe('copy')
  })

  it('is nothing for those that run before one reserves', () => {
    const free = Object.entries(REGISTRY).filter(([, { needs }]) => needs === 'nothing')
    expect(free.map(([kind]) => kind).sort()).toEqual(['queue', 'recover', 'reserve', 'route'])
  })
})

describe('the code', () => {
  it("is read before the command's words", () => {
    expect(readCode(['--as', 'k7', 'tap', 'Save'])).toEqual({ code: 'k7', words: ['tap', 'Save'] })
  })

  it('is none when the line starts with the command', () => {
    expect(readCode(['tap', '--as'])).toEqual({ code: null, words: ['tap', '--as'] })
    expect(readCode([])).toEqual({ code: null, words: [] })
  })

  it('is refused when missing after --as', () => {
    expect(() => readCode(['--as'])).toThrow(new UsageError('--as takes the code `devcheck reserve` printed'))
  })
})

describe('parseCommand', () => {
  it('reads a command of two words by its action', () => {
    expect(parseCommand(['walk', 'stop', '--force'])).toEqual({ command: 'walk-stop', force: true })
    expect(parseCommand(['walk', 'jump', 'end', '--offset', '5'])).toEqual({
      command: 'walk-jump',
      mark: 'end',
      options: { route: undefined, offset: 5, accuracy: undefined },
    })
  })

  it.each([
    [['walk', 'sideways'], 'unknown walk action "sideways"'],
    [['walk'], 'unknown walk action ""'],
    [['wlak', 'to', 'end'], 'unknown command "wlak"'],
    [[], 'no command'],
    [['cleanup'], 'unknown command "cleanup"'],
    [['reserve', 'k7'], 'expected reserve with no arguments'],
    [['queue', 'k7'], 'expected queue with no arguments'],
    [['release', 'k7'], 'expected release with no arguments'],
    [['adb'], 'expected adb <argument>...'],
  ])('refuses %j', (argv, message) => {
    expect(() => parseCommand(argv)).toThrow(message)
  })
})

describe('build-has', () => {
  it('looks for a string in the bundle', () => {
    expect(parseCommand(['build-has', 'OnFootLog'])).toEqual({ command: 'build-has', text: 'OnFootLog', commit: false })
  })

  it('asks for a commit with --commit', () => {
    expect(parseCommand(['build-has', '--commit', 'c7f942b'])).toEqual({ command: 'build-has', text: 'c7f942b', commit: true })
  })
})

describe('import-gpx', () => {
  it("reads the difficulty as the app names it, Easy unless told", () => {
    expect(parseCommand(['import-gpx', 'climb.gpx', '--difficulty', 'Medium'])).toEqual({ command: 'import-gpx', file: 'climb.gpx', difficulty: 'medium', sport: 'hike' })
    expect(parseCommand(['import-gpx', 'climb.gpx'])).toEqual({ command: 'import-gpx', file: 'climb.gpx', difficulty: 'easy', sport: 'hike' })
  })

  it('imports for the sport given, a hike unless told', () => {
    expect(parseCommand(['import-gpx', 'climb.gpx', '--sport', 'ride'])).toEqual({ command: 'import-gpx', file: 'climb.gpx', difficulty: 'easy', sport: 'ride' })
  })

  it('refuses a difficulty or a sport the app does not have', () => {
    expect(() => parseCommand(['import-gpx', 'x.gpx', '--difficulty', 'Brutal'])).toThrow('--difficulty must be one of Easy, Medium, Hard')
    expect(() => parseCommand(['import-gpx', 'x.gpx', '--sport', 'unicycle'])).toThrow('--sport must be one of walk, hike, run, trail-run, ride')
  })
})

describe('stage-gpx', () => {
  it('reads the file to stage', () => {
    expect(parseCommand(['stage-gpx', 'climb.gpx'])).toEqual({ command: 'stage-gpx', file: 'climb.gpx' })
  })

  it('refuses no file, or two', () => {
    expect(() => parseCommand(['stage-gpx'])).toThrow('expected stage-gpx <file>')
    expect(() => parseCommand(['stage-gpx', 'a.gpx', 'b.gpx'])).toThrow('expected stage-gpx <file>')
  })

  it('starts the recorder: it reaches the phone', () => {
    expect(startsTheRecorder(parseCommand(['stage-gpx', 'climb.gpx']))).toBe(true)
  })
})

describe('clear', () => {
  it('takes no arguments', () => {
    expect(parseCommand(['clear'])).toEqual({ command: 'clear' })
    expect(() => parseCommand(['clear', 'x'])).toThrow('expected clear with no arguments')
  })
})

describe('delete', () => {
  it('reads the kind and the id', () => {
    expect(parseCommand(['delete', 'activity', '12'])).toEqual({ command: 'delete', kind: 'activity', id: 12 })
  })

  it.each([
    [['delete', 'trail', 'climb'], 'the id must be a whole number, as `list` gives it'],
    [['delete', 'trail', '1.5'], 'the id must be a whole number, as `list` gives it'],
    [['delete', 'route', '5'], 'expected delete trail|activity <id>'],
    [['delete', 'trail'], 'expected delete trail|activity <id>'],
  ])('refuses %j', (argv, message) => {
    expect(() => parseCommand(argv)).toThrow(message)
  })
})

describe('recover', () => {
  it('lists with no number, and adds the one given', () => {
    expect(parseCommand(['recover'])).toEqual({ command: 'recover', number: null })
    expect(parseCommand(['recover', '12'])).toEqual({ command: 'recover', number: 12 })
  })

  it.each([
    [['recover', 'hike'], 'the number must be one `recover` gives'],
    [['recover', '0'], 'the number must be one `recover` gives'],
    [['recover', '1.5'], 'the number must be one `recover` gives'],
    [['recover', '1', '2'], 'expected recover [<n>]'],
  ])('refuses %j', (argv, message) => {
    expect(() => parseCommand(argv)).toThrow(message)
  })
})

describe('record', () => {
  it.each(['pause', 'resume', 'discard'])('reads record %s, which takes no arguments', (action) => {
    expect(parseCommand(['record', action])).toEqual({ command: `record-${action}` })
    expect(() => parseCommand(['record', action, 'x'])).toThrow(`expected record ${action} with no arguments`)
  })

  it('starts with the sport given, a hike by default', () => {
    expect(parseCommand(['record', 'start', '--sport', 'trail-run'])).toEqual({ command: 'record-start', sport: 'trail-run', people: [] })
    expect(parseCommand(['record', 'start'])).toEqual({ command: 'record-start', sport: 'hike', people: [] })
  })

  it('starts with each companion --with names, and sends them to the start hook', async () => {
    const start = parseCommand(['record', 'start', '--with', 'Ana', '--with', 'Ben'])
    expect(start).toEqual({ command: 'record-start', sport: 'hike', people: ['Ana', 'Ben'] })
    await runCommand(start)
    expect(hookData).toHaveBeenLastCalledWith('record-start', { sport: 'hike', people: ['Ana', 'Ben'] })
  })

  it('saves under the name given, with the effort the app reads, none when none is given', () => {
    expect(parseCommand(['record', 'save', 'climb', '--effort', 'Hard'])).toEqual({
      command: 'record-save',
      name: 'climb',
      effort: 'hard',
      names: {},
    })
    expect(parseCommand(['record', 'save', 'Col de la Croix'])).toStrictEqual({
      command: 'record-save',
      name: 'Col de la Croix',
      effort: undefined,
      sport: undefined,
      names: { people: undefined, tags: undefined },
    })
  })

  it('saves with each companion --with names', () => {
    expect(parseCommand(['record', 'save', 'climb', '--with', 'Ana', '--with', 'Ben'])).toMatchObject({
      command: 'record-save',
      name: 'climb',
      names: { people: ['Ana', 'Ben'] },
    })
  })

  it('saves with each tag --tag names', () => {
    expect(parseCommand(['record', 'save', 'climb', '--tag', 'snow', '--tag', 'dawn'])).toMatchObject({
      command: 'record-save',
      names: { tags: ['snow', 'dawn'] },
    })
  })

  it('sends the companions and the tags to the save hook, leaving out those not given', async () => {
    await expect(runCommand(parseCommand(['record', 'save', 'climb', '--with', 'Ana', '--tag', 'snow', '--tag', 'dawn']))).resolves.toBe(
      'recording 42 saved as activity 31',
    )
    expect(hookData).toHaveBeenLastCalledWith('record-save', expect.objectContaining({ name: 'climb', people: ['Ana'], tags: ['snow', 'dawn'] }))
    await runCommand(parseCommand(['record', 'save', 'climb']))
    expect(hookData).toHaveBeenLastCalledWith('record-save', { name: 'climb' })
  })

  it('shows --tag in its usage line and its help', () => {
    const lines = USAGE.split('\n')
    const at = lines.findIndex((line) => line.trim().startsWith('record save '))
    expect(lines[at]).toContain('[--tag <name>]...')
    const help = lines.slice(at + 1, lines.findIndex((line, i) => i > at && /^ {2}[a-z]/.test(line))).join(' ')
    expect(help).toMatch(/the tag each --tag\s+names/)
  })

  it("saves with the sport given, the recording's when none is", () => {
    expect(parseCommand(['record', 'save', 'climb', '--sport', 'ride'])).toEqual({
      command: 'record-save',
      name: 'climb',
      sport: 'ride',
      names: {},
    })
    expect(parseCommand(['record', 'save', 'climb'])).toEqual({ command: 'record-save', name: 'climb', sport: undefined, names: {} })
  })

  it.each([
    [['record', 'save'], 'expected record save <name>'],
    [['record', 'save', 'climb', '--effort', 'Brutal'], '--effort must be one of Easy, Moderate, Hard, Max'],
    [['record', 'save', 'climb', '--sport', 'unicycle'], '--sport must be one of walk, hike, run, trail-run, ride'],
    [['record', 'stop'], 'unknown record action "stop"'],
    [['record', 'start', 'x'], 'expected record start [--sport <sport>] [--with <name>]...'],
    [['record', 'start', '--sport', 'Ride'], '--sport must be one of walk, hike, run, trail-run, ride'],
  ])('refuses %j', (argv, message) => {
    expect(() => parseCommand(argv)).toThrow(message)
  })

  it('starts the recorder: it reaches the phone', () => {
    expect(startsTheRecorder(parseCommand(['record', 'start']))).toBe(true)
  })
})

describe('the read and select hooks', () => {
  it('reads list, select and clear-selection into what the hooks are sent', () => {
    expect(parseCommand(['list', 'trails'])).toEqual({ command: 'list', kind: 'trail' })
    expect(parseCommand(['list', 'activities'])).toEqual({ command: 'list', kind: 'activity' })
    expect(parseCommand(['select', 'trail', '5'])).toEqual({ command: 'select', kind: 'trail', id: 5 })
    expect(parseCommand(['select', 'activity', '12'])).toEqual({ command: 'select', kind: 'activity', id: 12 })
    expect(parseCommand(['clear-selection'])).toEqual({ command: 'clear-selection' })
  })

  it.each([
    [['list'], 'expected list trails|activities'],
    [['list', 'trail'], 'expected list trails|activities'],
    [['select', 'trail'], 'expected select trail|activity <id>'],
    [['select', 'trails', '5'], 'expected select trail|activity <id>'],
    [['select', 'trail', 'climb'], 'the id must be a whole number, as `list` gives it'],
    [['select', 'trail', '1.5'], 'the id must be a whole number, as `list` gives it'],
    [['clear-selection', 'trail'], 'expected clear-selection with no arguments'],
  ])('refuses %j', (argv, message) => {
    expect(() => parseCommand(argv)).toThrow(message)
  })
})

describe('prepare-launch', () => {
  it('reads the splash and how long readiness is held back, not at all unless told', () => {
    expect(parseCommand(['prepare-launch', 'still'])).toEqual({ command: 'prepare-launch', splash: 'still', holdMs: 0 })
    expect(parseCommand(['prepare-launch', 'normal', '--hold', '3000'])).toEqual({ command: 'prepare-launch', splash: 'normal', holdMs: 3000 })
  })

  it.each([
    [['prepare-launch'], 'expected prepare-launch normal|still'],
    [['prepare-launch', 'first'], 'expected prepare-launch normal|still'],
    [['prepare-launch', 'still', '--hold', 'long'], '--hold must be a number'],
    [['prepare-launch', 'still', '--hold', '10001'], '--hold must be a whole number of milliseconds from 0 to 10000'],
  ])('refuses %j', (argv, message) => {
    const parse = () => parseCommand(argv)
    expect(parse).toThrow(UsageError)
    expect(parse).toThrow(message)
  })
})

describe('drag', () => {
  it("reads the shot's name, the two points and the hold", () => {
    expect(parseCommand(['drag', 'scrub', '200,1800', '800,1790', '--hold', '500'])).toEqual({
      command: 'drag',
      name: 'scrub',
      from: { x: 200, y: 1800 },
      to: { x: 800, y: 1790 },
      holdMs: 500,
    })
  })

  it.each([
    [['drag', 'scrub', '200,1800', '--hold', '500'], 'expected drag <name> <X,Y> <X,Y> --hold MS'],
    [['drag', '200,1800', '800,1790', '--hold', '500'], 'expected drag <name> <X,Y> <X,Y> --hold MS'],
    [['drag', 'scrub', '200', '800,1790', '--hold', '500'], 'a point must be X,Y in screen pixels'],
    [['drag', 'scrub', '200,1800', '800,', '--hold', '500'], 'a point must be X,Y in screen pixels'],
    [['drag', 'scrub', '200,1800', 'right,1790', '--hold', '500'], 'a point must be X,Y in screen pixels'],
    [['drag', 'scrub', '200,1800', '800,1790'], 'drag needs --hold MS'],
    [['drag', 'scrub', '200,1800', '800,1790', '--hold', 'long'], '--hold must be a number'],
    [['drag', 'scrub', '200,1800', '800,1790', '--hold', '-1'], '--hold'],
    [['drag', 'scrub', '200,1800', '800,1790', '--hold=-1'], '--hold must be a whole number of milliseconds from 0 to 10000'],
    [['drag', 'scrub', '200,1800', '800,1790', '--hold', '10001'], '--hold must be a whole number of milliseconds from 0 to 10000'],
    [['drag', 'scrub', '200,1800', '800,1790', '--hold', '0.5'], '--hold must be a whole number of milliseconds from 0 to 10000'],
  ])('refuses %j', (argv, message) => {
    const parse = () => parseCommand(argv)
    expect(parse).toThrow(UsageError)
    expect(parse).toThrow(message)
  })
})

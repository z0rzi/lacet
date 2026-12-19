jest.mock('../hookData', () => ({ hookData: jest.fn(async () => ({ sessionId: 42, activityId: 31 })) }))

import { hookData } from '../hookData'
import { parseCommand, parseVideo, runCommand, startsTheRecorder, USAGE, UsageError } from '../commandLine'

describe('startsTheRecorder', () => {
  it.each([['build-has', 'OnFootLog'], ['labels'], ['log'], ['walk', 'to', 'end', '--pace', 'walk']])(
    'starts it for %s, which reaches the phone',
    (...argv) => {
      expect(startsTheRecorder(parseCommand(argv))).toBe(true)
    },
  )

  it.each([['route', 'DEVCHECK flat', '200'], ['walk', 'status'], ['walk', 'stop'], ['cleanup'], ['build']])(
    'leaves it alone for %s, which writes a file, stops the recorder, closes a check after cleanup or builds',
    (...argv) => {
      expect(startsTheRecorder(parseCommand(argv))).toBe(false)
    },
  )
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
    expect(parseCommand(['import-gpx', 'DEVCHECK-climb.gpx', '--difficulty', 'Medium'])).toEqual({ command: 'import-gpx', file: 'DEVCHECK-climb.gpx', difficulty: 'medium', sport: 'hike' })
    expect(parseCommand(['import-gpx', 'DEVCHECK-climb.gpx'])).toEqual({ command: 'import-gpx', file: 'DEVCHECK-climb.gpx', difficulty: 'easy', sport: 'hike' })
  })

  it('imports for the sport given, a hike unless told', () => {
    expect(parseCommand(['import-gpx', 'DEVCHECK-climb.gpx', '--sport', 'ride'])).toEqual({ command: 'import-gpx', file: 'DEVCHECK-climb.gpx', difficulty: 'easy', sport: 'ride' })
  })

  it('refuses a difficulty or a sport the app does not have', () => {
    expect(() => parseCommand(['import-gpx', 'x.gpx', '--difficulty', 'Brutal'])).toThrow('--difficulty must be one of Easy, Medium, Hard')
    expect(() => parseCommand(['import-gpx', 'x.gpx', '--sport', 'unicycle'])).toThrow('--sport must be one of walk, hike, run, trail-run, ride')
  })
})

describe('stage-gpx', () => {
  it('reads the file to stage', () => {
    expect(parseCommand(['stage-gpx', 'DEVCHECK-climb.gpx'])).toEqual({ command: 'stage-gpx', file: 'DEVCHECK-climb.gpx' })
  })

  it('refuses no file, or two', () => {
    expect(() => parseCommand(['stage-gpx'])).toThrow('expected stage-gpx <file>')
    expect(() => parseCommand(['stage-gpx', 'a.gpx', 'b.gpx'])).toThrow('expected stage-gpx <file>')
  })

  it('starts the recorder: it reaches the phone', () => {
    expect(startsTheRecorder(parseCommand(['stage-gpx', 'DEVCHECK-climb.gpx']))).toBe(true)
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
    [['delete', 'trail', 'DEVCHECK climb'], 'the id must be a whole number, as `list` gives it'],
    [['delete', 'trail', '1.5'], 'the id must be a whole number, as `list` gives it'],
    [['delete', 'route', '5'], 'expected delete trail|activity <id>'],
    [['delete', 'trail'], 'expected delete trail|activity <id>'],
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
    expect(parseCommand(['record', 'start', '--sport', 'trail-run'])).toEqual({ command: 'record-start', sport: 'trail-run' })
    expect(parseCommand(['record', 'start'])).toEqual({ command: 'record-start', sport: 'hike' })
  })

  it('saves under the DEVCHECK name, with the effort the app reads, none when none is given', () => {
    expect(parseCommand(['record', 'save', 'climb', '--effort', 'Hard'])).toEqual({
      command: 'record-save',
      name: 'DEVCHECK climb',
      effort: 'hard',
      names: { people: [], tags: [] },
    })
    expect(parseCommand(['record', 'save', 'DEVCHECK climb'])).toStrictEqual({
      command: 'record-save',
      name: 'DEVCHECK climb',
      effort: undefined,
      sport: undefined,
      names: { people: [], tags: [] },
    })
  })

  it('saves with each companion --with names, under its DEVCHECK name', () => {
    expect(parseCommand(['record', 'save', 'climb', '--with', 'Ana', '--with', 'DEVCHECK Ben'])).toMatchObject({
      command: 'record-save',
      name: 'DEVCHECK climb',
      names: { people: ['DEVCHECK Ana', 'DEVCHECK Ben'], tags: [] },
    })
  })

  it('saves with each tag --tag names, under its DEVCHECK name', () => {
    expect(parseCommand(['record', 'save', 'climb', '--tag', 'snow', '--tag', 'DEVCHECK dawn'])).toMatchObject({
      command: 'record-save',
      names: { people: [], tags: ['DEVCHECK snow', 'DEVCHECK dawn'] },
    })
  })

  it('sends the companions and the tags to the save hook, none when none is given', async () => {
    await expect(runCommand(parseCommand(['record', 'save', 'climb', '--with', 'Ana', '--tag', 'snow', '--tag', 'dawn']))).resolves.toBe(
      'agent session 42 saved as activity 31',
    )
    expect(hookData).toHaveBeenLastCalledWith('record-save', expect.objectContaining({ name: 'DEVCHECK climb', people: ['DEVCHECK Ana'], tags: ['DEVCHECK snow', 'DEVCHECK dawn'] }))
    await runCommand(parseCommand(['record', 'save', 'climb']))
    expect(hookData).toHaveBeenLastCalledWith('record-save', expect.objectContaining({ people: [], tags: [] }))
  })

  it('shows --tag in its usage line and its help', () => {
    const lines = USAGE.split('\n')
    const at = lines.findIndex((line) => line.trim().startsWith('record save '))
    expect(lines[at]).toContain('[--tag <name>]...')
    const help = lines.slice(at + 1, lines.findIndex((line, i) => i > at && /^ {2}[a-z]/.test(line))).join(' ')
    expect(help).toMatch(/the tag DEVCHECK <name> of\s+each --tag/)
  })

  it("saves with the sport given, the recording's when none is", () => {
    expect(parseCommand(['record', 'save', 'climb', '--sport', 'ride'])).toEqual({
      command: 'record-save',
      name: 'DEVCHECK climb',
      sport: 'ride',
      names: { people: [], tags: [] },
    })
    expect(parseCommand(['record', 'save', 'climb'])).toEqual({ command: 'record-save', name: 'DEVCHECK climb', sport: undefined, names: { people: [], tags: [] } })
  })

  it.each([
    [['record', 'save'], 'expected record save <name>'],
    [['record', 'save', 'climb', '--effort', 'Brutal'], '--effort must be one of Easy, Moderate, Hard, Max'],
    [['record', 'save', 'climb', '--sport', 'unicycle'], '--sport must be one of walk, hike, run, trail-run, ride'],
    [['record', 'stop'], 'unknown record action "stop"'],
    [['record', 'start', 'x'], 'expected record start [--sport <sport>]'],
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
    [['select', 'trail', 'DEVCHECK climb'], 'the id must be a whole number, as `list` gives it'],
    [['select', 'trail', '1.5'], 'the id must be a whole number, as `list` gives it'],
    [['clear-selection', 'trail'], 'expected clear-selection with no arguments'],
  ])('refuses %j', (argv, message) => {
    expect(() => parseCommand(argv)).toThrow(message)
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

describe('parseVideo', () => {
  it('reads the name, the steps and the default tail', () => {
    expect(parseVideo(['flick-card', 'labels', 'flick 540,1300 540,2100'])).toEqual({ name: 'flick-card', tailMs: 1000, steps: ['labels', 'flick 540,1300 540,2100'] })
  })

  it('reads a tail given', () => {
    expect(parseVideo(['flick-card', '--tail', '0', 'labels']).tailMs).toBe(0)
  })

  it.each([
    [[], /expected video <name>/],
    [['flick-card'], /expected video <name>/],
    [['flick-card', '--tail', '20000', 'labels'], /--tail must be a whole number of milliseconds from 0 to 10000/],
  ])('refuses %j', (argv, message) => {
    const parse = () => parseVideo(argv)
    expect(parse).toThrow(UsageError)
    expect(parse).toThrow(message)
  })
})

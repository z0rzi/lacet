import { UsageError } from '../commandArgs'
import { LIST_COMMANDS, listEntry, readList, type Step } from '../steps'
import { usageText } from '../usageText'

describe('readList', () => {
  it('reads do and video, and no other command', () => {
    expect(readList(['do', 'labels', 'shot map'])).not.toBeNull()
    expect(readList(['video', 'flick-card', 'labels'])).not.toBeNull()
    expect(readList(['labels'])).toBeNull()
    expect(readList([])).toBeNull()
  })

  it.each([
    [['do'], 'do needs at least one step'],
    [['video'], 'expected video <name> [--tail MS] <step>...'],
    [['video', 'flick-card'], 'expected video <name> [--tail MS] <step>...'],
    [['video', 'flick-card', '--tail', '20000', 'labels'], '--tail must be a whole number of milliseconds from 0 to 10000'],
    [['do', 'video x labels'], 'step 1 (video x labels): video is not a step: a recording runs its own list: run it on its own'],
    [['do', 'queue'], 'step 1 (queue): queue is not a step: a list runs under a reservation already taken: run it on its own, first'],
    [['do', 'labels', 'adb shell ls'], "step 2 (adb shell ls): adb is not a step: its exit code is adb's, which a list does not read: run it on its own"],
    [['do', 'do labels'], 'step 1 (do labels): do is not a step: a step list cannot hold another list'],
    [['video', 'x', 'do labels'], 'step 1 (do labels): do is not a step: a step list cannot hold another list'],
    [['video', 'x', 'video y labels'], 'step 1 (video y labels): video is not a step: a recording runs its own list: run it on its own'],
  ])('refuses %j', (argv, message) => {
    const read = () => readList(argv)
    expect(read).toThrow(UsageError)
    expect(read).toThrow(new UsageError(message))
  })

  it('needs what its steps need, once for the list', () => {
    expect(readList(['do', 'labels', "tap 'Trails'"])?.needs).toBe('copy')
    expect(readList(['do', 'labels', 'state'])?.needs).toBe('reservation')
    expect(readList(['video', 'flick-card', 'labels'])?.needs).toBe('reservation')
  })

  it('runs the steps of do once, and gives their exit code', async () => {
    const ran: Step[][] = []
    const code = await readList(['do', 'labels', 'back'])?.launch(async (steps) => {
      ran.push(steps)
      return 3
    })
    expect(code).toBe(3)
    expect(ran.map((steps) => steps.map(({ command }) => command))).toEqual([[{ command: 'labels' }, { command: 'back' }]])
  })
})

describe("video's arguments", () => {
  const parse = (args: string[]) => LIST_COMMANDS.find(({ usage }) => usage.startsWith('video '))?.parse(args)

  it('are the name, the steps and a tail of one second by default', () => {
    expect(parse(['flick-card', 'labels', 'flick 540,1300 540,2100'])).toEqual({ name: 'flick-card', tailMs: 1000, steps: ['labels', 'flick 540,1300 540,2100'] })
  })

  it('take a tail of nothing', () => {
    expect(parse(['flick-card', '--tail', '0', 'labels'])).toEqual({ name: 'flick-card', tailMs: 0, steps: ['labels'] })
  })
})

describe('a list command declared beside do and video', () => {
  const lists = [
    ...LIST_COMMANDS,
    listEntry({
      usage: 'repeat <times> <step>...',
      help: ['run the steps in order, that many times', 'over'],
      step: { refused: 'a repetition runs on its own' },
      parse: ([times, ...steps]) => ({ times: Number(times), steps }),
      run: async ({ times }, runSteps) => {
        let code = 0
        for (let i = 0; i < times && code === 0; i++) code = await runSteps(() => `turn ${i + 1}`)
        return code
      },
    }),
  ]

  it('has its lines in the usage text', () => {
    expect(usageText(lists).split('\n').slice(-2)).toEqual([
      '  repeat <times> <step>...        run the steps in order, that many times',
      '                                  over',
    ])
  })

  it('is refused as a step for its own reason, and refuses the other lists', () => {
    expect(() => readList(['do', 'repeat 2 labels'], lists)).toThrow('step 1 (repeat 2 labels): repeat is not a step: a repetition runs on its own')
    expect(() => readList(['repeat', '2', 'do labels'], lists)).toThrow('step 1 (do labels): do is not a step: a step list cannot hold another list')
  })

  it('is launched by its name, on its own arguments', async () => {
    const turns: string[] = []
    const code = await readList(['repeat', '2', 'labels', 'back'], lists)?.launch(async (steps, stepTime) => {
      turns.push(`${stepTime?.()}: ${steps.map(({ text }) => text).join(', ')}`)
      return 0
    })
    expect(code).toBe(0)
    expect(turns).toEqual(['turn 1: labels, back', 'turn 2: labels, back'])
  })
})

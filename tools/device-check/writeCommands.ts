import { exactly, itemArgs, noArguments, num, options, pair, UsageError } from './commandArgs'
import { entry } from './commandEntry'
import { hookData } from './hookData'
import { recordReport } from './hookReply'
import { recover } from './recover'
import { writeRoute } from './routeFile'
import type { RouteStart } from './routeSpec'
import { stageGpx } from './stage'
import { walkJump, walkStatus, walkStop, walkTo, type MoveOptions } from './walk'
import { deleteItem, importGpx } from './writeHooks'

const A_WRITE = "a write to the app's data: run it on its own, so its answer is read before the next command"
const A_MOVE = 'a move is a long wait: run it on its own, in the background, so the harness reports its end'

const WALK_OPTIONS = {
  pace: { type: 'string' },
  route: { type: 'string' },
  offset: { type: 'string' },
  accuracy: { type: 'string' },
  force: { type: 'boolean', default: false },
} as const

// Every `walk` action takes every walk option.
function walkArgs(args: string[]) {
  const { values, positionals } = options(args, WALK_OPTIONS)
  const move: MoveOptions = { route: values.route, offset: num(values.offset, 'offset'), accuracy: num(values.accuracy, 'accuracy') }
  return { values, positionals, move }
}

// The app's difficulties (src/trails/difficulty.ts) as the command line spells them; the
// cross-check test holds the two together.
export const DIFFICULTIES = ['Easy', 'Medium', 'Hard']

// The app's efforts (src/features/effort/effort.ts) as the command line spells them; held as the
// difficulties are.
export const EFFORTS = ['Easy', 'Moderate', 'Hard', 'Max']

function effortOption(value: string): string {
  if (!EFFORTS.includes(value)) throw new UsageError(`--effort must be one of ${EFFORTS.join(', ')}`)
  return value.toLowerCase()
}

// The app's sports (src/sport/sport.ts) as it stores them; held as the difficulties are.
export const SPORTS = ['walk', 'hike', 'run', 'trail-run', 'ride']
export const DEFAULT_SPORT = 'hike'

function sportOption(value: string): string {
  if (!SPORTS.includes(value)) throw new UsageError(`--sport must be one of ${SPORTS.join(', ')}`)
  return value
}

const A_RECORDING = 'it drives a recording: run it on its own'

// `record pause|resume|discard`: one hook each, on the live recording.
const recordAction = (action: 'pause' | 'resume' | 'discard', help: string[]) =>
  entry({
    usage: `record ${action}`,
    help,
    parse: noArguments(`record ${action}`),
    run: async () => recordReport(`record-${action}`, await hookData(`record-${action}`)),
    step: { refused: A_RECORDING },
    startsTheRecorder: true,
    needs: 'copy',
  })

// The commands that write: the phone's position, a GPX file, a recording, the app's data.
export const WRITE_COMMANDS = {
  'walk-to': entry({
    usage: 'walk to <mark|end> --pace walk|fast|<m/s> [--route FILE] [--offset M] [--accuracy M]',
    help: ['move along the route, one fix a second; returns at the mark'],
    parse: (args: string[]) => {
      const { values, positionals, move } = walkArgs(args)
      return { mark: exactly(positionals, 1, 'walk to <mark>')[0], pace: values.pace, options: move }
    },
    run: (c) => walkTo(c.mark, c.pace, c.options),
    step: { refused: A_MOVE },
    startsTheRecorder: true,
    needs: 'copy',
  }),
  'walk-jump': entry({
    usage: 'walk jump <mark|end> [--route FILE] [--offset M] [--accuracy M]',
    help: ['put the position at a mark; refused while recording'],
    parse: (args: string[]) => {
      const { positionals, move } = walkArgs(args)
      return { mark: exactly(positionals, 1, 'walk jump <mark>')[0], options: move }
    },
    run: (c) => walkJump(c.mark, c.options),
    step: { refused: A_MOVE },
    startsTheRecorder: true,
    needs: 'copy',
  }),
  // `walk status` and `walk stop` read and write no debug log, so they start no recorder.
  'walk-status': entry({
    usage: 'walk status',
    help: ['route, mark, offset, whether a walk moves, whether the mock is on'],
    parse: (args: string[]) => {
      walkArgs(args)
      return {}
    },
    run: () => walkStatus(),
    step: { refused: A_MOVE },
    startsTheRecorder: false,
    needs: 'reservation',
  }),
  'walk-stop': entry({
    usage: 'walk stop [--force]',
    help: ['stop the mock, the phone is back on real GPS (--force: cutting short a walk of yours that moves)'],
    parse: (args: string[]) => ({ force: walkArgs(args).values.force }),
    run: (c) => walkStop(c.force),
    step: { refused: A_MOVE },
    startsTheRecorder: false,
    needs: 'reservation',
  }),
  route: entry({
    usage: 'route <name> <stretch>... [--from LAT,LNG] [--bearing DEG] [--ele M]',
    help: ['write a GPX of that name; stretch = LENGTH, LENGTH:GRADE% or LENGTH:noele'],
    parse: (args: string[]) => {
      const { values, positionals } = options(args, { from: { type: 'string' }, bearing: { type: 'string' }, ele: { type: 'string' } })
      const [name, ...stretches] = positionals
      if (!name) throw new UsageError('expected route <name> <stretch>...')
      const from = values.from === undefined ? undefined : pair(values.from, '--from must be LAT,LNG')
      const start: Partial<RouteStart> = {
        ...(from ? { lat: from[0], lng: from[1] } : {}),
        ...(values.bearing !== undefined ? { bearing: num(values.bearing, 'bearing') } : {}),
        ...(values.ele !== undefined ? { ele: num(values.ele, 'ele') } : {}),
      }
      return { name, stretches, start }
    },
    run: (c) => writeRoute(c.name, c.stretches, c.start),
    step: { refused: 'it writes a file and touches no phone: run it on its own' },
    startsTheRecorder: false,
    needs: 'nothing',
  }),
  'import-gpx': entry({
    usage: `import-gpx <file> [--difficulty Easy|Medium|Hard] [--sport ${SPORTS.join('|')}]`,
    help: [
      'push a GPX into the hook folder and import it through a check hook, named by its',
      "title, for a hike unless --sport says otherwise; prints the new trail's id",
    ],
    parse: (args: string[]) => {
      const { values, positionals } = options(args, { difficulty: { type: 'string', default: 'Easy' }, sport: { type: 'string', default: DEFAULT_SPORT } })
      const file = exactly(positionals, 1, 'import-gpx <file>')[0]
      if (!DIFFICULTIES.includes(values.difficulty)) throw new UsageError(`--difficulty must be one of ${DIFFICULTIES.join(', ')}`)
      return { file, difficulty: values.difficulty.toLowerCase(), sport: sportOption(values.sport) }
    },
    run: (c) => importGpx(c.file, c.difficulty, c.sport),
    step: { refused: A_WRITE },
    startsTheRecorder: true,
    needs: 'copy',
  }),
  'stage-gpx': entry({
    usage: 'stage-gpx <file>',
    help: [
      'push a GPX into the shared Download folder, as DEVCHECK-route-<its title>.gpx, where',
      "the system file picker lists it, for an import through the app's own screens",
    ],
    parse: (args: string[]) => ({ file: exactly(args, 1, 'stage-gpx <file>')[0] }),
    run: (c) => stageGpx(c.file),
    step: { refused: 'it writes a file to shared storage: run it on its own' },
    startsTheRecorder: true,
    needs: 'copy',
  }),
  'record-start': entry({
    usage: `record start [--sport ${SPORTS.join('|')}] [--with <name>]...`,
    help: [
      'start an agent session through a check hook, a hike unless --sport says otherwise,',
      'with the companion each --with names (repeat it), none without;',
      'refused, never prompting, when a permission is missing, location is off, the app',
      'is behind or a recording is live',
    ],
    parse: (args: string[]) => {
      const { values, positionals } = options(args, {
        sport: { type: 'string', default: DEFAULT_SPORT },
        with: { type: 'string', multiple: true, default: [] },
      })
      exactly(positionals, 0, 'record start [--sport <sport>] [--with <name>]...')
      return { sport: sportOption(values.sport), people: values.with }
    },
    run: async (c) => recordReport('record-start', await hookData('record-start', { sport: c.sport, people: c.people })),
    step: { refused: A_RECORDING },
    startsTheRecorder: true,
    needs: 'copy',
  }),
  'record-pause': recordAction('pause', ['pause the live recording']),
  'record-resume': recordAction('resume', ['resume the live recording; refused, never prompting, as record start is']),
  'record-discard': recordAction('discard', ['discard the live recording']),
  'record-save': entry({
    usage: `record save <name> [--effort Easy|Moderate|Hard|Max] [--sport ${SPORTS.join('|')}] [--with <name>]... [--tag <name>]...`,
    help: [
      'save the paused recording as the activity <name>, linked to the trail shown,',
      "with the recording's sport unless --sport says otherwise, no effort unless",
      "--effort gives one, the recording's company unless --with names another, and",
      'the tag each --tag names (repeat --with or --tag for more)',
    ],
    parse: (args: string[]) => {
      const { values, positionals } = options(args, {
        effort: { type: 'string' },
        sport: { type: 'string' },
        with: { type: 'string', multiple: true },
        tag: { type: 'string', multiple: true },
      })
      const [name] = exactly(positionals, 1, 'record save <name>')
      return {
        name,
        effort: values.effort === undefined ? undefined : effortOption(values.effort),
        sport: values.sport === undefined ? undefined : sportOption(values.sport),
        // The names given to each links field, under the field's code (src/features/*), as the save
        // hook reads them, which keeps the recording's where none are given; the cross-check test
        // holds the codes to the app's.
        names: { people: values.with, tags: values.tag },
      }
    },
    run: async (c) =>
      recordReport('record-save', await hookData('record-save', { name: c.name, effort: c.effort, sport: c.sport, ...c.names })),
    step: { refused: A_RECORDING },
    startsTheRecorder: true,
    needs: 'copy',
  }),
  // It runs with no reservation, so with no release after it to stop a recorder.
  recover: entry({
    usage: 'recover [<n>]',
    help: [
      'list the activities left on the check copies thrown away in the last seven days that',
      "the owner's data does not hold, each with its number, name, distance and the copy's",
      "day, and the copies that cannot be read; with a number, add that one to the owner's",
      'data, once however often it is asked. Refused while the phone is reserved, while the',
      'owner records, and while the app is on a check copy',
    ],
    parse: (args: string[]) => {
      const [number] = args.length === 0 ? [] : exactly(args, 1, 'recover [<n>]')
      if (number !== undefined && !/^[1-9]\d*$/.test(number)) throw new UsageError('the number must be one `recover` gives')
      return { number: number === undefined ? null : Number(number) }
    },
    run: (c) => recover(c.number),
    step: { refused: 'it runs while no agent has the phone: run it on its own, with no reservation' },
    startsTheRecorder: false,
    needs: 'nothing',
  }),
  delete: entry({
    usage: 'delete trail|activity <id>',
    help: ["delete one item through a check hook, a trail with its offline map unless it is the owner's"],
    parse: (args: string[]) => itemArgs(args, 'delete trail|activity <id>'),
    run: (c) => deleteItem(c.kind, c.id),
    step: { refused: A_WRITE },
    startsTheRecorder: true,
    needs: 'copy',
  }),
}

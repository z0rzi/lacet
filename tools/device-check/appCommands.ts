import { build } from './build'
import { buildHas, buildHolds } from './buildHas'
import { exactly, itemArgs, noArguments, num, options, screenPoint, usage, UsageError } from './commandArgs'
import { entry } from './commandEntry'
import { drag } from './drag'
import { checkHold } from './dragPlan'
import { checkWholeMs } from './duration'
import { flick } from './flick'
import { checkFlickMs, DEFAULT_FLICK_MS } from './flickPlan'
import { frames } from './frames'
import { checkBurst } from './framesPlan'
import { hookData } from './hookData'
import { listReport, preparedReport, stateReport } from './hookReply'
import { back, clear, enter, typeText } from './keys'
import { readLog } from './logCommand'
import { crop, labels, scroll, shot, tap, waitFor, type TapOptions } from './look'
import { reportNativeErrors } from './nativeErrors'
import { rawAdb } from './rawAdb'
import type { Point } from './screenPoint'
import type { ScrollDirection } from './scrollPlan'
import { snapshot } from './snapshot'
import { typingScript } from './typing'
import { zoom } from './zoom'

// The app's splashes (src/splash/nextSplash.ts) and the longest hold its hook takes, as the command
// line spells them; the cross-check test holds the two together.
export const SPLASHES = ['normal', 'still']
export const LONGEST_HOLD_MS = 10_000

// The commands that read the app, drive its screens, build it, or send the phone a raw adb
// command.
export const APP_COMMANDS = {
  labels: entry({
    usage: 'labels',
    help: ['the labels on screen in one line, and the time the read took; no file'],
    parse: noArguments('labels'),
    run: () => labels(),
    step: true,
    startsTheRecorder: true,
    needs: 'reservation',
  }),
  shot: entry({
    usage: 'shot <name>',
    help: ['screenshot NN-name.png, a half-width copy to read, dump and labels'],
    parse: (args: string[]) => ({ name: exactly(args, 1, 'shot <name>')[0] }),
    run: (c) => shot(c.name),
    step: true,
    startsTheRecorder: true,
    needs: 'reservation',
  }),
  frames: entry({
    usage: 'frames <name> --count N --every MS',
    help: ["N screenshots MS apart, one half-width strip NN-name.strip.png, each frame's time"],
    parse: (args: string[]) => {
      const { values, positionals } = options(args, { count: { type: 'string' }, every: { type: 'string' } })
      const [name] = exactly(positionals, 1, 'frames <name> --count N --every MS')
      const count = num(values.count, 'count')
      const everyMs = num(values.every, 'every')
      if (count === undefined || everyMs === undefined) throw new UsageError('frames needs --count N and --every MS')
      usage(() => checkBurst(count, everyMs))
      return { name, count, everyMs }
    },
    run: (c) => frames(c.name, c.count, c.everyMs),
    step: true,
    startsTheRecorder: true,
    needs: 'reservation',
  }),
  crop: entry({
    usage: 'crop <shot> <label>',
    help: ['cut a shot to one control, found by label in its dump'],
    parse: (args: string[]) => {
      const [ref, label] = exactly(args, 2, 'crop <shot> <label>')
      return { ref, label }
    },
    run: (c) => crop(c.ref, c.label),
    step: true,
    startsTheRecorder: true,
    needs: 'reservation',
  }),
  tap: entry({
    usage: 'tap <label> [--hold MS] [--until <label> | --until-gone <label>] [--timeout S]',
    help: [
      'tap (or long-press) the control with this label or text once it stands still,',
      'then wait for the label to appear (or go; default 10 s) or for the screen to',
      'settle; prints what it caused and the labels on screen',
    ],
    parse: (args: string[]) => {
      const { values, positionals } = options(args, {
        hold: { type: 'string' },
        until: { type: 'string' },
        'until-gone': { type: 'string' },
        timeout: { type: 'string' },
      })
      const [label] = exactly(positionals, 1, 'tap <label>')
      const until = values['until-gone'] ?? values.until
      if (values.until !== undefined && values['until-gone'] !== undefined) throw new UsageError('tap takes --until or --until-gone, not both')
      if (values.timeout !== undefined && until === undefined) throw new UsageError('--timeout bounds --until or --until-gone')
      const tapOptions: TapOptions = {
        holdMs: num(values.hold, 'hold'),
        until: until === undefined ? undefined : { label: until, gone: values['until-gone'] !== undefined },
        timeoutS: num(values.timeout, 'timeout'),
      }
      return { label, options: tapOptions }
    },
    run: (c) => tap(c.label, c.options),
    step: true,
    startsTheRecorder: true,
    needs: 'copy',
  }),
  scroll: entry({
    usage: 'scroll up|down',
    help: [
      'drag the largest list on screen by a third of its height (down: the rows below),',
      'then wait for it to settle; prints what it caused and the labels on screen',
    ],
    parse: (args: string[]): { direction: ScrollDirection } => {
      const [direction] = exactly(args, 1, 'scroll up|down')
      if (direction !== 'up' && direction !== 'down') throw new UsageError('expected scroll up|down')
      return { direction }
    },
    run: (c) => scroll(c.direction),
    step: true,
    startsTheRecorder: true,
    needs: 'copy',
  }),
  drag: entry({
    usage: 'drag <name> <X,Y> <X,Y> --hold MS',
    help: [
      'one finger down at the first point, along a straight line to the second, held there',
      'MS (10000 at most), then a shot under it, as shot <name> takes; then it lifts',
    ],
    parse: (args: string[]) => {
      const { values, positionals } = options(args, { hold: { type: 'string' } })
      const [name, ...ends] = exactly(positionals, 3, 'drag <name> <X,Y> <X,Y> --hold MS')
      const [from, to] = ends.map((end) => screenPoint(end, 'a point'))
      const holdMs = num(values.hold, 'hold')
      if (holdMs === undefined) throw new UsageError('drag needs --hold MS')
      usage(() => checkHold(holdMs))
      return { name, from, to, holdMs }
    },
    run: (c) => drag(c.name, c.from, c.to, c.holdMs),
    step: true,
    startsTheRecorder: true,
    needs: 'copy',
  }),
  flick: entry({
    usage: 'flick <X,Y> <X,Y> [--ms MS]',
    help: [
      'one quick swipe from the first point to the second in MS ms (80 by default, 10 to',
      '500), lifted at speed so the app reads a fling',
    ],
    parse: (args: string[]) => {
      const { values, positionals } = options(args, { ms: { type: 'string' } })
      const [from, to] = exactly(positionals, 2, 'flick <X,Y> <X,Y>').map((end) => screenPoint(end, 'a point'))
      const ms = num(values.ms, 'ms') ?? DEFAULT_FLICK_MS
      usage(() => checkFlickMs(ms))
      return { from, to, ms }
    },
    run: (c) => flick(c.from, c.to, c.ms),
    step: true,
    startsTheRecorder: true,
    needs: 'copy',
  }),
  back: entry({
    usage: 'back',
    help: [
      'press the back key, then wait for the screen to settle; prints what it caused',
      'and the labels on screen',
    ],
    parse: noArguments('back'),
    run: () => back(),
    step: true,
    startsTheRecorder: true,
    needs: 'copy',
  }),
  type: entry({
    usage: 'type <text>',
    help: [
      'type the text into the focused text field (printable ASCII; spaces as they are);',
      'refused, with no key sent, unless a text field has the focus',
    ],
    parse: (args: string[]) => {
      const [text] = exactly(args, 1, "type '<text>'")
      usage(() => typingScript(text))
      return { text }
    },
    run: (c) => typeText(c.text),
    step: true,
    startsTheRecorder: true,
    needs: 'copy',
  }),
  clear: entry({
    usage: 'clear',
    help: [
      'empty the focused text field, to replace its text with `type`; refused, with no',
      'key sent, unless a text field has the focus',
    ],
    parse: noArguments('clear'),
    run: () => clear(),
    step: true,
    startsTheRecorder: true,
    needs: 'copy',
  }),
  enter: entry({
    usage: 'enter',
    help: [
      'press Enter in the focused text field, then wait for the screen to settle; prints',
      'what it caused and the labels on screen; refused, with no key sent, unless a text',
      'field has the focus',
    ],
    parse: noArguments('enter'),
    run: () => enter(),
    step: true,
    startsTheRecorder: true,
    needs: 'copy',
  }),
  zoom: entry({
    usage: 'zoom in|out [--at X,Y] [--steps N]',
    help: ['two-finger pinch about a point (default: the screen centre), 10 steps'],
    parse: (args: string[]): { direction: 'in' | 'out'; at: Point | undefined; steps: number } => {
      const { values, positionals } = options(args, { at: { type: 'string' }, steps: { type: 'string', default: '10' } })
      const [direction] = exactly(positionals, 1, 'zoom in|out')
      if (direction !== 'in' && direction !== 'out') throw new UsageError('expected zoom in|out')
      const at = values.at === undefined ? undefined : screenPoint(values.at, '--at')
      return { direction, at, steps: num(values.steps, 'steps') ?? 10 }
    },
    run: (c) => zoom(c.direction, c.at, c.steps),
    step: true,
    startsTheRecorder: true,
    needs: 'copy',
  }),
  'wait-for': entry({
    usage: 'wait-for <label> [--gone] [--timeout S]',
    help: ['wait for a label or text to appear (or go); prints the time waited'],
    parse: (args: string[]) => {
      const { values, positionals } = options(args, { gone: { type: 'boolean', default: false }, timeout: { type: 'string', default: '20' } })
      return { label: exactly(positionals, 1, 'wait-for <label>')[0], gone: values.gone, timeoutS: num(values.timeout, 'timeout') ?? 20 }
    },
    run: (c) => waitFor(c.label, c.gone, c.timeoutS),
    step: true,
    startsTheRecorder: true,
    needs: 'reservation',
  }),
  state: entry({
    usage: 'state',
    help: [
      "the app's state through a check hook: the screen in front, the selection, the",
      'map and follow modes, the recording phase and whether it is an agent session,',
      "the build's identity; launches Lacet and waits until it has loaded when no",
      'hook answers',
    ],
    parse: noArguments('state'),
    run: async () => stateReport(await hookData('state')),
    step: true,
    startsTheRecorder: true,
    needs: 'reservation',
  }),
  list: entry({
    usage: 'list trails|activities',
    help: ["how many trails (or activities) the app holds, and each one's id; no name"],
    parse: (args: string[]): { kind: 'trail' | 'activity' } => {
      const [plural] = exactly(args, 1, 'list trails|activities')
      if (plural !== 'trails' && plural !== 'activities') throw new UsageError('expected list trails|activities')
      return { kind: plural === 'trails' ? 'trail' : 'activity' }
    },
    run: async (c) => listReport(c.kind, await hookData('list', { kind: c.kind })),
    step: true,
    startsTheRecorder: true,
    needs: 'reservation',
  }),
  select: entry({
    usage: 'select trail|activity <id>',
    help: ['show the trail (or activity) on the map, as its list row does; refused while recording'],
    parse: (args: string[]) => itemArgs(args, 'select trail|activity <id>'),
    run: async (c) => {
      await hookData('select', { kind: c.kind, id: c.id })
      return `selected ${c.kind} ${c.id}`
    },
    step: true,
    startsTheRecorder: true,
    needs: 'copy',
  }),
  'clear-selection': entry({
    usage: 'clear-selection',
    help: ['show nothing on the map; refused while recording'],
    parse: noArguments('clear-selection'),
    run: async () => {
      await hookData('clear-selection')
      return 'selection cleared'
    },
    step: true,
    startsTheRecorder: true,
    needs: 'copy',
  }),
  'prepare-launch': entry({
    usage: 'prepare-launch normal|still [--hold MS]',
    help: [
      "the next launch's splash through a check hook, the launch animation or the still",
      'lace, and how long its readiness is held back (0 by default, 10000 at most); it',
      'serves one launch',
    ],
    parse: (args: string[]) => {
      const { values, positionals } = options(args, { hold: { type: 'string' } })
      const [splash] = exactly(positionals, 1, 'prepare-launch normal|still')
      if (!SPLASHES.includes(splash)) throw new UsageError('expected prepare-launch normal|still')
      const holdMs = num(values.hold, 'hold') ?? 0
      usage(() => checkWholeMs('--hold', holdMs, 0, LONGEST_HOLD_MS))
      return { splash, holdMs }
    },
    run: async (c) => preparedReport(await hookData('prepare-launch', { splash: c.splash, holdMs: c.holdMs })),
    step: true,
    startsTheRecorder: true,
    needs: 'copy',
  }),
  snapshot: entry({
    usage: 'snapshot',
    help: [
      "the app's database (a consistent copy) and its stored preferences (without the",
      "last camera) into the evidence folder, through a check hook, then deleted on the",
      'phone; prints the two paths',
    ],
    parse: noArguments('snapshot'),
    run: () => snapshot(),
    step: true,
    startsTheRecorder: true,
    needs: 'reservation',
  }),
  build: entry({
    usage: 'build',
    help: [
      "compute the build's identity, then build the release with check hooks for the",
      "phone's architecture, install it and open it on your check copy, or on a new one when",
      'the copy in place is not yours; prints the identity first. Refused while the owner',
      'records, and stopped once they do or take the phone back',
    ],
    parse: noArguments('build'),
    run: async () => {
      const { code, report } = await build()
      process.exitCode = code
      return report
    },
    step: { refused: 'a build takes many minutes: run it on its own, in the background' },
    // It installs and opens the app, whose launch the next command's recorder copies in from logcat.
    startsTheRecorder: false,
    needs: 'reservation',
  }),
  adb: entry({
    usage: 'adb <argument>...',
    help: [
      "run the toolkit's adb with the arguments as given, for what no other command does;",
      "prints adb's output and exits with its code",
    ],
    parse: (args: string[]) => {
      if (args.length === 0) throw new UsageError('expected adb <argument>...')
      return { args }
    },
    run: async (c) => {
      process.exitCode = await rawAdb(c.args)
      return undefined
    },
    step: { refused: "its exit code is adb's, which a list does not read: run it on its own" },
    startsTheRecorder: true,
    needs: 'reservation',
  }),
  'build-has': entry({
    usage: 'build-has <string> | --commit <rev>',
    help: [
      'whether the installed JS bundle contains the string; with --commit, whether the',
      'installed build holds the commit, from the identity `state` gives, or on a build',
      "without hooks the capture's last launch",
    ],
    parse: (args: string[]) =>
      args[0] === '--commit'
        ? { text: exactly(args.slice(1), 1, 'build-has --commit <rev>')[0], commit: true }
        : { text: exactly(args, 1, 'build-has <string> | --commit <rev>')[0], commit: false },
    run: async (c) => {
      if (c.commit) {
        const { held, report } = await buildHolds(c.text)
        if (!held) process.exitCode = 1
        return report
      }
      const { found, report } = await buildHas(c.text)
      if (!found) process.exitCode = 1
      return report
    },
    step: { refused: 'it pulls the installed bundle, a long wait: run it on its own, in the background' },
    startsTheRecorder: true,
    needs: 'reservation',
  }),
  log: entry({
    usage: 'log [--area AREA]...',
    help: [
      "the app's debug-log entries recorded since the check's first command, every",
      "process, oldest first, then the capture's path; --area keeps one area (repeat it)",
    ],
    parse: (args: string[]) => {
      const { values, positionals } = options(args, { area: { type: 'string', multiple: true, default: [] } })
      exactly(positionals, 0, 'log [--area AREA]...')
      return { areas: values.area }
    },
    run: (c) => readLog(c.areas),
    step: true,
    startsTheRecorder: true,
    needs: 'reservation',
  }),
  'native-errors': entry({
    usage: 'native-errors',
    help: [
      "Mapbox layer/source, ReactNativeJS and FATAL lines from logcat since",
      "Lacet's process started, positions redacted; exits 1 on any",
    ],
    parse: noArguments('native-errors'),
    run: async () => {
      const { found, report } = await reportNativeErrors()
      if (found) process.exitCode = 1
      return report
    },
    step: { refused: 'its finding is its exit code, not a failure: run it on its own' },
    startsTheRecorder: true,
    needs: 'reservation',
  }),
}

import { num, options, usage, UsageError } from './commandArgs'
import { commandWords, mostOf, type Declaration, type Need } from './commandEntry'
import { needOf, parseCommand, REGISTRY, type Command } from './commandLine'
import { video } from './video'
import { checkTail, DEFAULT_TAIL_MS } from './videoPlan'

export interface Step { text: string; command: Command }

const firstWord = ({ usage: signature }: Declaration) => commandWords(signature)[0]

const SINGLE_COMMANDS: Declaration[] = Object.values(REGISTRY)

// The commands a step list may hold, each by its first word.
export const STEPS = [...new Set(SINGLE_COMMANDS.filter(({ step }) => step === true).map(firstWord))]

// A command that runs a list of steps, declared once: its usage, its refusal as a step, its parse
// and its launch are read from here.
interface ListEntry<P extends { steps: string[] }> extends Declaration {
  // No list holds another.
  step: { refused: string }
  // The arguments after the command's name, read into its step lines and what else it runs on;
  // nothing runs.
  parse(args: string[]): P
  // Runs the steps through `runItsSteps`, whose `stepTime` is printed with each step, and gives the
  // exit code.
  run(command: P, runItsSteps: (stepTime?: () => string) => Promise<number>): Promise<number>
}

export const listEntry = <P extends { steps: string[] }>(declared: ListEntry<P>) => declared

export const LIST_COMMANDS: ListEntry<{ steps: string[] }>[] = [
  listEntry({
    usage: 'do <step>...',
    help: [
      'run the steps in order, one quoted command line each, all read before the first',
      'runs; stops at the first failure with its exit code; a step is one of',
      STEPS.join(', '),
    ],
    step: { refused: 'a step list cannot hold another list' },
    parse: (steps) => {
      if (steps.length === 0) throw new UsageError('do needs at least one step')
      return { steps }
    },
    run: (_, runItsSteps) => runItsSteps(),
  }),
  listEntry({
    usage: 'video <name> [--tail MS] <step>...',
    help: [
      'record the screen with scrcpy to NN-name.mp4 while the steps run as in do, then',
      "MS more (1000 by default, 0 to 10000); prints each step's start in the video,",
      'then its path, frames and length; needs scrcpy on PATH (nix-shell -p scrcpy)',
    ],
    step: { refused: 'a recording runs its own list: run it on its own' },
    parse: (args) => {
      const { values, positionals } = options(args, { tail: { type: 'string' } })
      const [name, ...steps] = positionals
      if (name === undefined || steps.length === 0) throw new UsageError('expected video <name> [--tail MS] <step>...')
      const tailMs = num(values.tail, 'tail') ?? DEFAULT_TAIL_MS
      usage(() => checkTail(tailMs))
      return { name, tailMs, steps }
    },
    run: ({ name, tailMs }, runItsSteps) => video(name, tailMs, runItsSteps),
  }),
]

// Why a step list refuses the commands it does not take, each by its first word.
export const refusedSteps = (lists: Declaration[]): Record<string, string> =>
  Object.fromEntries(
    [...SINGLE_COMMANDS, ...lists].flatMap((declared) => (declared.step === true ? [] : [[firstWord(declared), declared.step.refused]])),
  )

function parseStep(text: string, refused: Record<string, string>): Command {
  const words = splitWords(text)
  const [name] = words
  if (name === undefined) throw new UsageError('it is empty')
  if (refused[name] !== undefined) throw new UsageError(`${name} is not a step: ${refused[name]}`)
  if (!STEPS.includes(name)) throw new UsageError(`unknown command "${name}"`)
  return parseCommand(words)
}

// One step's command line split into its arguments as a POSIX shell splits words: blanks separate,
// single quotes keep everything, double quotes keep everything but `\"` and `\\`, a backslash
// outside quotes keeps the next character.
function splitWords(text: string): string[] {
  const words: string[] = []
  let word: string | null = null
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (/\s/.test(ch)) {
      if (word !== null) words.push(word)
      word = null
      continue
    }
    word ??= ''
    if (ch === "'") {
      const end = text.indexOf("'", i + 1)
      if (end === -1) throw new UsageError('a single quote is not closed')
      word += text.slice(i + 1, end)
      i = end
    } else if (ch === '"') {
      let j = i + 1
      for (; j < text.length && text[j] !== '"'; j++) {
        if (text[j] === '\\' && (text[j + 1] === '"' || text[j + 1] === '\\')) j++
        word += text[j]
      }
      if (j >= text.length) throw new UsageError('a double quote is not closed')
      i = j
    } else if (ch === '\\') {
      if (i + 1 >= text.length) throw new UsageError('a backslash ends the step')
      word += text[++i]
    } else {
      word += ch
    }
  }
  if (word !== null) words.push(word)
  return words
}

// Every step of a list read before the first runs; a step that cannot run stops the list,
// named by its place in it.
export function parseSteps(texts: string[], refused: Record<string, string>): Step[] {
  return texts.map((text, i) => {
    try {
      return { text, command: parseStep(text, refused) }
    } catch (error) {
      if (!(error instanceof UsageError)) throw error
      throw new UsageError(`step ${i + 1} (${text}): ${error.message}`)
    }
  })
}

type RunList = (steps: Step[], stepTime?: () => string) => Promise<number>

interface ReadList {
  // What its steps need, asked for once before the first.
  needs: Need
  launch(runList: RunList): Promise<number>
}

// The list command a command line names, its steps all read; null for any other command.
export function readList([name, ...args]: string[], lists = LIST_COMMANDS): ReadList | null {
  const list = lists.find((declared) => firstWord(declared) === name)
  if (!list) return null
  const parsed = list.parse(args)
  const steps = parseSteps(parsed.steps, refusedSteps(lists))
  return {
    needs: mostOf(steps.map(({ command }) => needOf(command))),
    launch: (runList) => list.run(parsed, (stepTime) => runList(steps, stepTime)),
  }
}

export interface StepRunner {
  run(command: Command): Promise<string | undefined>
  print(text: string): void
  // Reports a failed step as the command line reports a failed command, and gives its exit code.
  failed(error: unknown): number
}

// Runs the steps in order, each under a header naming it; the first failure ends the list with
// that step's exit code.
export async function runSteps(steps: Step[], runner: StepRunner): Promise<number> {
  for (const [i, step] of steps.entries()) {
    runner.print(`[${i + 1}/${steps.length}] ${step.text}`)
    try {
      const output = await runner.run(step.command)
      if (output !== undefined) runner.print(output)
    } catch (error) {
      const code = runner.failed(error)
      const left = steps.length - i - 1
      runner.print(`step ${i + 1} of ${steps.length} failed (exit ${code}): ${left} step${left === 1 ? '' : 's'} not run`)
      return code
    }
  }
  return 0
}

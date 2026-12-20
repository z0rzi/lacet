import { APP_COMMANDS } from './appCommands'
import { UsageError } from './commandArgs'
import { commandWords, type Entry, type Need } from './commandEntry'
import { RESERVATION_COMMANDS } from './reservationCommands'
import { WRITE_COMMANDS } from './writeCommands'

const COMMANDS = { ...RESERVATION_COMMANDS, ...WRITE_COMMANDS, ...APP_COMMANDS }

type Kind = keyof typeof COMMANDS
type Payloads = { [K in Kind]: ReturnType<(typeof COMMANDS)[K]['parse']> }
export const REGISTRY: { [K in Kind]: Entry<Payloads[K]> } = COMMANDS

export type Command = { [K in Kind]: { command: K } & Payloads[K] }[Kind]

const NAMED = (Object.keys(REGISTRY) as Kind[]).map((kind) => ({ kind, words: commandWords(REGISTRY[kind].usage) }))

export const startsTheRecorder = ({ command }: Command) => REGISTRY[command].startsTheRecorder

export const needOf = ({ command }: Command): Need => REGISTRY[command].needs

// The reservation's code, given once before the command's words, and those words.
export function readCode(argv: string[]): { code: string | null; words: string[] } {
  if (argv[0] !== '--as') return { code: null, words: argv }
  const [, code, ...words] = argv
  if (code === undefined) throw new UsageError('--as takes the code `devcheck reserve` printed')
  return { code, words }
}

// The words of a command line, read into the command they name; nothing runs.
export function parseCommand(argv: string[]): Command {
  const [first, ...rest] = argv
  if (!first) throw new UsageError('no command')
  const named = NAMED.filter(({ words }) => words[0] === first)
  if (named.length === 0) throw new UsageError(`unknown command "${first}"`)
  const [action, ...afterAction] = rest
  const found = named.find(({ words }) => words.length === 1 || words[1] === action)
  if (!found) throw new UsageError(`unknown ${first} action "${action ?? ''}"`)
  const args = found.words.length === 1 ? rest : afterAction
  // The kind and the payload come from the same entry, a pairing the union cannot express.
  return { command: found.kind, ...REGISTRY[found.kind].parse(args) } as Command
}

const run = <K extends Kind>(kind: K, command: Payloads[K]) => REGISTRY[kind].run(command)

export async function runCommand(command: Command): Promise<string | undefined> {
  return run(command.command, command)
}

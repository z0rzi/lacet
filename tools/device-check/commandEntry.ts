// What a command needs before it runs, the least first: nothing; the reservation of the phone, for a
// read; or the reservation with the app on the check copy, for what drives the app, writes to it or
// moves the position.
const NEEDS = ['nothing', 'reservation', 'copy'] as const
export type Need = (typeof NEEDS)[number]

// What a list of commands needs: the most one of them does.
export const mostOf = (needs: Need[]): Need => NEEDS[Math.max(...needs.map((need) => NEEDS.indexOf(need)))]

// What every toolkit command declares, whether it does one thing or runs a list of steps: the usage
// text and the step lists read it from here.
export interface Declaration {
  // The signature, its leading lowercase words naming the command (`walk to`, `tap`).
  usage: string
  // What it does, one printed line each.
  help: string[]
  // A step list takes it, or refuses it for this reason.
  step: true | { refused: string }
}

// A command that does one thing, declared once: the parser, the runner and the recorder read the rest.
export interface Entry<P> extends Declaration {
  // The arguments after the command's words, read into what it runs on; nothing runs.
  parse(args: string[]): P
  // Its result, printed by the caller; a command that streams its progress prints that itself.
  run(command: P): Promise<string | undefined> | string | undefined
  // A command that reaches the phone starts the recorder first, so a check is recorded from its
  // first command.
  startsTheRecorder: boolean
  needs: Need
}

export const entry = <P>(declared: Entry<P>) => declared

// The words that name a command, read off its signature.
export const commandWords = (signature: string): string[] => {
  const words = signature.split(' ')
  const end = words.findIndex((word) => !/^[a-z][a-z-]*$/.test(word))
  return end === -1 ? words : words.slice(0, end)
}

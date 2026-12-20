import { commandWords, type Declaration } from './commandEntry'
import { REGISTRY } from './commandLine'
import { LIST_COMMANDS } from './steps'

const HELP_COLUMN = 34

function usageLines({ usage, help: [first, ...more] }: Declaration): string[] {
  const indent = ' '.repeat(HELP_COLUMN)
  const head = usage.length <= HELP_COLUMN - 4 ? [`  ${usage.padEnd(HELP_COLUMN - 2)}${first}`] : [`  ${usage}`, `${indent}${first}`]
  return [...head, ...more.map((line) => `${indent}${line}`)]
}

const inWords = new Intl.ListFormat('en', { type: 'conjunction' })

const FREE = Object.values(REGISTRY)
  .filter(({ needs }) => needs === 'nothing')
  .map(({ usage }) => `\`${commandWords(usage).join(' ')}\``)

export const usageText = (declared: Declaration[]) => ['devcheck [--as <code>] <command>', '', `every command but ${inWords.format(FREE)} takes the code \`reserve\` prints`, '', ...declared.flatMap(usageLines)].join('\n')

export const USAGE = usageText([...Object.values(REGISTRY), ...LIST_COMMANDS])

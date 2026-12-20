import { spawn } from 'node:child_process'
import { adbBinary } from './adb'
import { childExit } from './childExit'

// Runs the toolkit's adb with the arguments as given, on this command's own input and output, for as
// long as it takes; gives its exit code.
export async function rawAdb(args: string[]): Promise<number> {
  return (await childExit(spawn(adbBinary(), args, { stdio: 'inherit' }), 'adb')).code
}

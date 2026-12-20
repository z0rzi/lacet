import { Directory, File } from 'expo-file-system'
import { hookFolder } from '../../modules/check-hooks'
import { fileUri } from './fileUri'

// The hook folder's path, as adb reads it; a hook that needs it is refused while shared storage is
// unmounted.
export function hookFolderPath(): string {
  const folder = hookFolder()
  if (folder === null) throw new Error('the hook folder is unavailable: shared storage is not mounted')
  return folder
}

// Writes a JSON file of the hook folder, in place of the one of that name.
export function writeHookFile(name: string, text: string): void {
  const folder = hookFolderPath()
  const present = new File(fileUri(`${folder}/${name}`))
  // Created through the folder: a file that does not exist yet fails expo-file-system's write check.
  const file = present.exists ? present : new Directory(fileUri(folder)).createFile(name, 'application/json')
  file.write(text)
}

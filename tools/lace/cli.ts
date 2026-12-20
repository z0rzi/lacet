import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DRAWING_PATH, madeFiles } from './madeFiles'

const root = join(__dirname, '..', '..')

for (const { path, content } of madeFiles(readFileSync(join(root, DRAWING_PATH), 'utf8'))) {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), content())
  console.log(path)
}

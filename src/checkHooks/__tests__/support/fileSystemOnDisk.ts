import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'

const pathOf = (uri: string) => decodeURIComponent(uri.replace(/^file:\/\//, '')).replace(/\/$/, '')

// The part of expo-file-system the check copies and the hook folder use, over real files under
// `root`, refusing what Android's implementation refuses: a rename onto an existing name, a create
// over one, a delete or a list of what is not there.
export function fileSystemOnDisk(root: () => string) {
  class Entry {
    path: string
    constructor(...parts: (string | Entry)[]) {
      this.path = join(...(parts.map((part) => (typeof part === 'string' ? pathOf(part) : part.path)) as [string]))
    }
    get name() {
      return basename(this.path)
    }
    delete() {
      if (!existsSync(this.path)) throw new Error(`uri '${this.path}' does not exist`)
      rmSync(this.path, { recursive: true })
    }
    rename(name: string) {
      const target = join(dirname(this.path), name)
      if (existsSync(target)) throw new Error(`${target} exists`)
      renameSync(this.path, target)
      this.path = target
    }
  }
  class File extends Entry {
    get uri() {
      return `file://${this.path}`
    }
    get exists() {
      return existsSync(this.path) && statSync(this.path).isFile()
    }
    textSync() {
      return readFileSync(this.path, 'utf8')
    }
    write(text: string) {
      if (!this.exists) throw new Error('the write check fails on a file that does not exist')
      writeFileSync(this.path, text)
    }
  }
  class Directory extends Entry {
    get uri() {
      return `file://${this.path}/`
    }
    get exists() {
      return existsSync(this.path) && statSync(this.path).isDirectory()
    }
    create({ intermediates = false }: { intermediates?: boolean } = {}) {
      if (existsSync(this.path)) throw new Error('it already exists')
      mkdirSync(this.path, { recursive: intermediates })
    }
    createFile(name: string) {
      writeFileSync(join(this.path, name), '', { flag: 'wx' })
      return new File(this, name)
    }
    list() {
      return readdirSync(this.path, { withFileTypes: true }).map((entry) => (entry.isDirectory() ? new Directory(this, entry.name) : new File(this, entry.name)))
    }
  }
  return {
    File,
    Directory,
    Paths: {
      get document() {
        return new Directory(root())
      },
    },
  }
}

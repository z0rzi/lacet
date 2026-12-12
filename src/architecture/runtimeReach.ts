import { resolvedImportGraph, runtimeImportSpecifiers } from './importResolution'
import { SourceFile } from './sourceScan'

// Each file's runtime imports: a whole-declaration `import type` loads nothing, so it is left out.
export const runtimeImportGraph = (files: SourceFile[]) => resolvedImportGraph(files, runtimeImportSpecifiers)

// A module that draws: a component file, or anything under the shared components directory.
export const isUiModule = (path: string) => path.startsWith('src/components/') || path.endsWith('.tsx')

// Every source file reached from `starts` by runtime imports, each with the shortest chain of files that
// reaches it, from one of `starts` to itself. A file `follow` refuses is reached but its imports are not.
export function reachFrom(
  graph: ReturnType<typeof runtimeImportGraph>,
  starts: string[],
  follow: (path: string) => boolean = () => true,
): Map<string, string[]> {
  const chains = new Map<string, string[]>()
  const queue: string[] = []
  for (const start of starts) {
    if (graph.has(start) && !chains.has(start)) {
      chains.set(start, [start])
      queue.push(start)
    }
  }
  for (let i = 0; i < queue.length; i += 1) {
    const path = queue[i]
    if (!follow(path)) continue
    for (const { target } of graph.get(path) ?? []) {
      if (target === null || chains.has(target)) continue
      chains.set(target, [...(chains.get(path) ?? []), target])
      queue.push(target)
    }
  }
  return chains
}

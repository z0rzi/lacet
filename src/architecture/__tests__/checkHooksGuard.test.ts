import { findUnguardedCheckHooks } from '../checkHooksGuard'
import { collectSourceFiles } from '../sourceScan'

const GUARDED = `const CheckHookDispatcher =
  process.env.EXPO_PUBLIC_DEBUG_CHECK_HOOKS === '1'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- why
      (require('../src/checkHooks/CheckHookDispatcher') as typeof import('../src/checkHooks/CheckHookDispatcher')).CheckHookDispatcher
    : null`

const SIDE = 'src/data/side/openedSide.ts'
const GUARDED_SIDE = `export const openedSide: DataSide =
  process.env.EXPO_PUBLIC_DEBUG_CHECK_HOOKS === '1'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- why
      (require('../../checkHooks/chosenSide') as typeof import('../../checkHooks/chosenSide')).chosenSide()
    : ownersData`

const GUARDED_MAPS = `const mapProvider =
  process.env.EXPO_PUBLIC_DEBUG_CHECK_HOOKS === '1'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- why
      (require('../src/checkHooks/offlineMaps') as typeof import('../src/checkHooks/offlineMaps')).keepingOwnersMaps(mapboxProvider)
    : mapboxProvider`

const GUARDED_TAG = `const CheckCopyTag =
  process.env.EXPO_PUBLIC_DEBUG_CHECK_HOOKS === '1'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- why
      (require('../src/checkHooks/CheckCopyTag') as typeof import('../src/checkHooks/CheckCopyTag')).CheckCopyTag
    : null`

const layout = (content: string) => [{ path: 'app/_layout.tsx', content }]

describe('the check hooks stay behind the flag', () => {
  it('holds in the tree', () => {
    expect(findUnguardedCheckHooks(collectSourceFiles())).toEqual([])
  })

  it('allows the require in a branch on the literal flag', () => {
    expect(findUnguardedCheckHooks(layout(GUARDED))).toEqual([])
  })

  it('allows each listed entry', () => {
    expect(findUnguardedCheckHooks([{ path: SIDE, content: GUARDED_SIDE }])).toEqual([])
    expect(findUnguardedCheckHooks(layout(`${GUARDED}\n${GUARDED_MAPS}\n${GUARDED_TAG}`))).toEqual([])
  })

  it('flags a guarded require of a file that is not a listed entry', () => {
    const content = GUARDED_SIDE.replaceAll('checkHooks/chosenSide', 'checkHooks/snapshot')
    expect(findUnguardedCheckHooks([{ path: SIDE, content }])).toEqual([SIDE])
  })

  it('flags a listed entry that is imported', () => {
    const content = "import { chosenSide } from '../../checkHooks/chosenSide'"
    expect(findUnguardedCheckHooks([{ path: SIDE, content }])).toEqual([SIDE])
  })

  it('flags a listed entry required on another condition', () => {
    const content = GUARDED_SIDE.replace("=== '1'", "!== '0'")
    expect(findUnguardedCheckHooks([{ path: SIDE, content }])).toEqual([SIDE])
  })

  it('flags a top-level import of hook code', () => {
    expect(findUnguardedCheckHooks(layout(`import { HOOKS } from '../src/checkHooks/hooks'`))).toEqual(['app/_layout.tsx'])
  })

  it('flags a require on another condition', () => {
    const content = GUARDED.replace("process.env.EXPO_PUBLIC_DEBUG_CHECK_HOOKS === '1'", '__DEV__')
    expect(findUnguardedCheckHooks(layout(content))).toEqual(['app/_layout.tsx'])
  })

  it('flags a second reference beside the guarded one', () => {
    expect(findUnguardedCheckHooks(layout(`${GUARDED}\nimport { replyText } from '../src/checkHooks/reply'`))).toEqual(['app/_layout.tsx'])
  })

  it('flags the native module bound outside the dispatcher', () => {
    const files = [{ path: 'src/trails/x.ts', content: "import { hookFolder } from '../../modules/check-hooks'" }]
    expect(findUnguardedCheckHooks(files)).toEqual(['src/trails/x.ts'])
  })

  it("flags the data layer's recovery code loaded outside the hooks, from the data layer too", () => {
    const files = [
      { path: 'src/store/x.ts', content: "import { addActivityFrom } from '../data/db/checkHooks/keptActivities'" },
      { path: 'src/data/db/x.ts', content: "import { addActivityFrom } from './checkHooks/keptActivities'" },
    ]
    expect(findUnguardedCheckHooks(files)).toEqual(['src/store/x.ts', 'src/data/db/x.ts'])
  })

  it('lets the hooks load it', () => {
    const files = [{ path: 'src/checkHooks/keptCopies.ts', content: "import { addActivityFrom } from '../data/db/checkHooks/keptActivities'" }]
    expect(findUnguardedCheckHooks(files)).toEqual([])
  })

  it('lets the dispatcher import its own files and the native module', () => {
    const files = [{ path: 'src/checkHooks/CheckHookDispatcher.tsx', content: "import { addCheckHookListener } from '../../modules/check-hooks'\nimport { HOOKS } from './hooks'" }]
    expect(findUnguardedCheckHooks(files)).toEqual([])
  })
})

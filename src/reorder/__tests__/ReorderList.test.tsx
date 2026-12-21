// Metro bundles the library's `src`, which is patched; Jest would load its `dist`, which is not.
jest.mock('react-native-sortables', () => jest.requireActual('react-native-sortables/src'))
jest.mock('react-native-reanimated', () => jest.requireActual('./support/oneThreadReanimated').oneThreadReanimated())

import { useEffect } from 'react'
import { View } from 'react-native'
import type { GestureTouchEvent } from 'react-native-gesture-handler'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { useCommonValuesContext, useDragContext, useItemContext } from 'react-native-sortables'
import { ReorderHandle, ReorderList } from '../ReorderList'

type Control = Record<'activate' | 'end' | 'fail', () => void>
type DragHandlers = Record<'onTouchesDown' | 'onTouchesUp' | 'onTouchesCancelled', (event: GestureTouchEvent, control: Control) => void>

const ROWS = ['a', 'b', 'c'] as const
const HEIGHT = 44

const onReorder = jest.fn()
let list: ReactTestRenderer
let drag: DragHandlers
let library: ReturnType<typeof useCommonValuesContext> & ReturnType<typeof useDragContext>
let frames: FrameRequestCallback[]

function Row({ code }: { code: string }) {
  const { gesture } = useItemContext()
  const common = useCommonValuesContext()
  const dragging = useDragContext()
  useEffect(() => {
    if (code !== 'a') return
    drag = (gesture as { handlers: DragHandlers }).handlers
    library = { ...common, ...dragging }
  })
  return (
    <View>
      <ReorderHandle label={`Drag ${code}`} />
    </View>
  )
}

const control: Control = { activate: jest.fn(), end: jest.fn(), fail: jest.fn() }
const finger = (down: boolean) => {
  const touch = { id: 0, x: 1, y: 1, absoluteX: 1, absoluteY: 1 }
  return { allTouches: down ? [touch] : [], changedTouches: [touch] } as unknown as GestureTouchEvent
}

// Holds row a by its handle and takes it under c.
const dragFirstToLast = () => {
  library.usesAbsoluteLayout.value = true
  library.itemWidths.value = 300
  library.itemHeights.value = { a: HEIGHT, b: HEIGHT, c: HEIGHT }
  library.itemLayoutPositions.value = { a: { x: 0, y: 0 }, b: { x: 0, y: HEIGHT }, c: { x: 0, y: 2 * HEIGHT } }
  drag.onTouchesDown(finger(true), control)
  for (let time = 16; time <= 64; time += 16) frames.splice(0).forEach((frame) => frame(time))
  expect(library.activeItemKey.value).toBe('a')
  library.handleOrderChange('a', 0, 2, ['b', 'c', 'a'])
}

beforeEach(() => {
  onReorder.mockClear()
  frames = []
  jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((frame) => frames.push(frame))
  act(() => {
    list = create(<ReorderList rows={ROWS} renderRow={(row) => <Row code={row} />} onReorder={onReorder} />)
  })
})

afterEach(() => {
  act(() => list.unmount())
  jest.restoreAllMocks()
})

test('tells the new order and the row that moved, once, when it is dropped', () => {
  dragFirstToLast()
  expect(onReorder).not.toHaveBeenCalled()
  drag.onTouchesUp(finger(false), control)
  expect(onReorder.mock.calls).toEqual([[['b', 'c', 'a'], 'a']])
})

test('tells nothing of a drag that is cancelled, its rows back in order', () => {
  dragFirstToLast()
  drag.onTouchesCancelled(finger(false), control)
  expect(library.indexToKey.value).toEqual(['a', 'b', 'c'])
  expect(onReorder).not.toHaveBeenCalled()
})

test('tells nothing of a drag whose list goes away', () => {
  dragFirstToLast()
  act(() => list.update(<View />))
  expect(onReorder).not.toHaveBeenCalled()
})

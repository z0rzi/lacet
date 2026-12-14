import { ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { StyleSheet, View, useWindowDimensions } from 'react-native'
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet'
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated'
import { useIsFocused, useRouter, type Href } from 'expo-router'
import { MapTokens } from '../theme/tokens'
import { useBackDismiss } from '../components/useBackDismiss'
import { CardFrame } from './CardFrame'
import { CardPipRow } from './CardPipRow'
import { GRAPH_BOTTOM_GAP, pipRow } from './sheetHeader'
import { SheetNavRow } from './SheetNavRow'
import { SheetMotion } from './SheetMotion'
import { sheetSnapPoints } from './sheetSnapPoints'
import { SHEET_COLLAPSED as COLLAPSED, SHEET_OPEN as OPEN } from './sheetIndex'
import type { SheetRest } from './sheetRest'
import { useSheetOpen } from './useSheetOpen'
import { useMapVisible } from './useMapVisible'
import { DetailsShownContext } from './detailsShown'
import { elevationGraph } from '../features/components'
import type { RouteDisplay } from '../elevation'
import type { MapMode } from './mapMode'

const ElevationGraph = elevationGraph.component

const DRAG_OFFSET: [number, number] = [-10, 10]

// The Map's one card, gorhom's sheet detached from the screen's edges, mounted in every state. Nothing
// shown and idle, it is the nav card: the nav row alone, which neither collapses nor opens. Otherwise
// it is the graph card: collapsed, the pip row, with the elevation graph under it when the state has a
// profile, shown at every height. Open it adds the state's details (scrolling past the cap) over the
// pinned nav row, which leads to the pushed screens. A change of state sends it to the new state's
// resting position; within a state it moves on its own only to take up its details' new height. The
// children are the details, and may be none.
export function MapInfoSheet({
  mode,
  rest,
  display,
  puck,
  animatedPosition,
  onSettled,
  children,
}: {
  mode: MapMode
  // The state's resting position.
  rest: SheetRest
  // What the graph draws, where `rest` holds one.
  display: RouteDisplay | null
  // The graph's you-are-here position as a profile distance; null draws none.
  puck: number | null
  animatedPosition?: SharedValue<number>
  // Told the snap point the card stands on after every move.
  onSettled: (index: number) => void
  children: ReactNode
}) {
  const router = useRouter()
  const focused = useIsFocused()
  const visible = useMapVisible()
  const { height: windowHeight } = useWindowDimensions()
  const sheetRef = useRef<BottomSheet>(null)
  const animatedIndex = useSharedValue(COLLAPSED)
  // The one open value: everything below that depends on open reads it.
  const open = useSheetOpen(animatedIndex)
  const [measuredDetails, setMeasuredDetails] = useState(0)

  const navCard = rest.kind === 'nav'
  const pip = pipRow(rest.graphHeight)
  const measured = sheetSnapPoints({
    rest,
    detailsHeight: children ? measuredDetails : 0,
    windowHeight,
  })
  const snapPoints = useSharedValue<(string | number)[]>([measured.rest, measured.open])

  const collapse = useCallback(() => sheetRef.current?.snapToIndex(COLLAPSED), [])
  const toggle = useCallback(() => sheetRef.current?.snapToIndex(open ? COLLAPSED : OPEN), [open])
  useBackDismiss(collapse, { open, focused })
  useEffect(() => {
    collapse()
  }, [mode, collapse])

  const navigate = useCallback(
    (href: Href) => {
      collapse()
      router.push(href)
    },
    [collapse, router],
  )

  // Details and nav row fade with the pull, so nothing of them shows while collapsed. The nav card is
  // the nav row, always shown.
  const revealStyle = useAnimatedStyle(() => ({
    opacity: interpolate(animatedIndex.value, [COLLAPSED, OPEN], [0, 1], Extrapolation.CLAMP),
  }))
  const hiddenWhileCollapsed = open ? 'auto' : 'no-hide-descendants'
  const navShown = navCard || open

  const footer = (
    <Animated.View
      style={navCard ? undefined : revealStyle}
      pointerEvents={navShown ? 'auto' : 'none'}
      importantForAccessibility={navShown ? 'auto' : 'no-hide-descendants'}
    >
      <SheetNavRow underDetails={!navCard} onNavigate={navigate} />
    </Animated.View>
  )

  return (
    <BottomSheet
      ref={sheetRef}
      index={COLLAPSED}
      snapPoints={snapPoints}
      // The snap points above are the whole contract; dynamic sizing (on by default in v5) would add
      // one of its own, uncapped and taken up under a finger too.
      enableDynamicSizing={false}
      enablePanDownToClose={false}
      // The snap points are the card's own heights above its bottom margin.
      detached
      bottomInset={rest.bottomInset}
      style={styles.sheet}
      // The nav card has no drag, and no pip to tap: its open snap point only keeps the snap points one
      // shape across states, and nothing reaches it.
      enableContentPanningGesture={!navCard}
      // The sheet claims vertical drags and leaves horizontal ones to the graph's scrub.
      activeOffsetY={DRAG_OFFSET}
      failOffsetX={DRAG_OFFSET}
      animatedPosition={animatedPosition}
      animatedIndex={animatedIndex}
      handleComponent={null}
      backgroundComponent={null}
    >
      <SheetMotion rest={measured.rest} open={measured.open} snapPoints={snapPoints} onSettled={onSettled} />
      <CardFrame animatedIndex={animatedIndex} footer={footer}>
        {navCard ? null : (
          <>
            <CardPipRow height={pip.height} slop={pip.slop} open={open} onToggle={toggle} />
            {rest.graphHeight !== null && display ? (
              <View style={styles.graph}>
                <ElevationGraph display={display} puck={puck} coveredTop={pip.slop} />
              </View>
            ) : null}
            {/* The details end at the nav row's top edge wherever the pull leaves it, so nothing of them
                lies under the row. Inside, they keep the open card's layout, so a drag never lays them
                out again. */}
            <View style={[styles.detailsClip, { top: rest.height, bottom: rest.navRowHeight }]}>
              <Animated.View
                style={[{ height: measured.open - rest.height }, revealStyle]}
                importantForAccessibility={hiddenWhileCollapsed}
              >
                <BottomSheetScrollView contentContainerStyle={{ paddingBottom: rest.navRowHeight }}>
                  {children ? (
                    <View style={styles.details} onLayout={(e) => setMeasuredDetails(e.nativeEvent.layout.height)}>
                      <DetailsShownContext.Provider value={open && visible}>{children}</DetailsShownContext.Provider>
                    </View>
                  ) : null}
                </BottomSheetScrollView>
              </Animated.View>
            </View>
          </>
        )}
      </CardFrame>
    </BottomSheet>
  )
}

const styles = StyleSheet.create({
  sheet: { marginHorizontal: MapTokens.overlayPadding },
  graph: { paddingHorizontal: 16, paddingBottom: GRAPH_BOTTOM_GAP },
  detailsClip: { position: 'absolute', left: 0, right: 0, overflow: 'hidden' },
  details: { paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
})

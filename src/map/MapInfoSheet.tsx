import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { StyleSheet, View, useWindowDimensions } from 'react-native'
import BottomSheet, { BottomSheetScrollView, type BottomSheetScrollViewMethods } from '@gorhom/bottom-sheet'
import Animated, { Extrapolation, interpolate, useAnimatedRef, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated'
import { useIsFocused, useRouter, type Href } from 'expo-router'
import { MapTokens } from '../theme/tokens'
import { SHEET_SPRING } from '../components/sheetSpring'
import { useBackDismiss } from '../components/useBackDismiss'
import { CoveredTopContext } from '../card/coveredTop'
import { PartShownContext } from '../card/partShown'
import { ReorderScrollContext } from '../reorder/reorderScroll'
import { CardFrame } from './CardFrame'
import { CardPipRow } from './CardPipRow'
import { pipRow } from './sheetHeader'
import { SheetNavRow } from './SheetNavRow'
import { SheetMotion } from './SheetMotion'
import { headFits, sheetSnapPoints } from './sheetSnapPoints'
import { SHEET_COLLAPSED as COLLAPSED, SHEET_OPEN as OPEN } from './sheetIndex'
import type { SheetRest } from './sheetRest'
import { useSheetOpen } from './useSheetOpen'
import { useMapVisible } from './useMapVisible'
import type { MapMode } from './mapMode'

const DRAG_OFFSET: [number, number] = [-10, 10]

// The Map's one card, gorhom's sheet detached from the screen's edges, mounted in every state. Nothing
// shown and idle, it is the nav card: the nav row alone, which neither collapses nor opens. Otherwise
// it is the detail card: collapsed, the pip row, with the top of the card's head under it when it has
// one. Pulling it up uncovers the rest of the head, then the state's details (scrolling past the cap)
// over the pinned nav row, which leads to the pushed screens. A change of state sends it to the new
// state's resting position; within a state it moves on its own only to take up its content's new
// height. The children are the details, and may be none.
export function MapInfoSheet({
  mode,
  rest,
  head,
  animatedPosition,
  onSettled,
  leaveEditor,
  children,
}: {
  mode: MapMode
  // The state's resting position.
  rest: SheetRest
  // Drawn whole under the pip row, the collapsed card cropping it to the fixed height `rest` holds for it.
  head: ReactNode
  animatedPosition?: SharedValue<number>
  // Told the snap point the card stands on after every move.
  onSettled: (index: number) => void
  // Given while the details are the card's editor: back to the card's own, in their place.
  leaveEditor?: () => void
  children: ReactNode
}) {
  const router = useRouter()
  const focused = useIsFocused()
  const visible = useMapVisible()
  const { height: windowHeight } = useWindowDimensions()
  const sheetRef = useRef<BottomSheet>(null)
  const scrollRef = useAnimatedRef<BottomSheetScrollViewMethods>()
  const animatedIndex = useSharedValue(COLLAPSED)
  // The one open value: everything below that depends on open reads it.
  const open = useSheetOpen(animatedIndex)
  const [measuredHead, setMeasuredHead] = useState(0)
  const [measuredDetails, setMeasuredDetails] = useState(0)

  const navCard = rest.kind === 'nav'
  // The details' scroll goes on under the nav row.
  const reorderScroll = useMemo(() => ({ scrollRef, coveredBottom: rest.navRowHeight }), [scrollRef, rest.navRowHeight])
  const pip = pipRow(rest.headHeight)
  const measured = sheetSnapPoints({
    rest,
    headLayoutHeight: measuredHead,
    detailsHeight: children ? measuredDetails : 0,
    windowHeight,
  })
  const snapPoints = useSharedValue<(string | number)[]>([measured.rest, measured.open])

  const collapse = useCallback(() => sheetRef.current?.snapToIndex(COLLAPSED), [])
  const toggle = useCallback(() => sheetRef.current?.snapToIndex(open ? COLLAPSED : OPEN), [open])
  // Back undoes one step: out of the editor first, then the card down.
  useBackDismiss(leaveEditor ?? collapse, { open, focused })
  useEffect(() => {
    collapse()
  }, [mode, collapse])

  // A card at rest collapsed is no longer being edited.
  const settled = useCallback(
    (index: number) => {
      if (index === COLLAPSED) leaveEditor?.()
      onSettled(index)
    },
    [leaveEditor, onSettled],
  )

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
      animationConfigs={SHEET_SPRING}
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
      // The sheet claims vertical drags and leaves horizontal ones to the elevation graph's scrub.
      activeOffsetY={DRAG_OFFSET}
      failOffsetX={DRAG_OFFSET}
      animatedPosition={animatedPosition}
      animatedIndex={animatedIndex}
      handleComponent={null}
      backgroundComponent={null}
    >
      <SheetMotion rest={measured.rest} open={measured.open} snapPoints={snapPoints} onSettled={settled} />
      <CardFrame animatedIndex={animatedIndex} footer={footer}>
        {navCard ? null : (
          <>
            <CardPipRow height={pip.height} slop={pip.slop} open={open} onToggle={toggle} />
            {rest.headHeight !== null ? (
              // Uncovered from its fixed height down to the nav row's top edge, wherever the pull leaves
              // it, so nothing uncovered lies under the row. A head that fits its place is not clipped: the
              // graph's puck reaches over its edge.
              <View
                style={[
                  styles.clip,
                  {
                    top: pip.height,
                    bottom: rest.navRowHeight,
                    minHeight: rest.headHeight,
                    overflow: headFits(rest.headHeight, measuredHead) ? 'visible' : 'hidden',
                  },
                ]}
              >
                {/* Out of the clip's flow, so a drag never lays it out again. */}
                <View style={styles.head} onLayout={(e) => setMeasuredHead(e.nativeEvent.layout.height)}>
                  <PartShownContext.Provider value={!visible ? 'none' : open ? 'whole' : 'top'}>
                    <CoveredTopContext.Provider value={pip.slop}>{head}</CoveredTopContext.Provider>
                  </PartShownContext.Provider>
                </View>
              </View>
            ) : null}
            {/* The details end at the nav row's top edge wherever the pull leaves it, so nothing of them
                lies under the row. Inside, they keep the open card's layout, so a drag never lays them
                out again. */}
            <View style={[styles.clip, styles.detailsClip, { top: measured.detailsTop, bottom: rest.navRowHeight }]}>
              <Animated.View
                style={[{ height: Math.max(0, measured.open - measured.detailsTop) }, revealStyle]}
                importantForAccessibility={hiddenWhileCollapsed}
              >
                {/* The details and the editor each have a scroll of their own, so each opens at its top. */}
                <BottomSheetScrollView
                  key={leaveEditor ? 'editor' : 'details'}
                  ref={scrollRef}
                  contentContainerStyle={{ paddingBottom: rest.navRowHeight }}
                >
                  {children ? (
                    <View style={styles.details} onLayout={(e) => setMeasuredDetails(e.nativeEvent.layout.height)}>
                      <PartShownContext.Provider value={open && visible ? 'whole' : 'none'}>
                        <ReorderScrollContext.Provider value={reorderScroll}>{children}</ReorderScrollContext.Provider>
                      </PartShownContext.Provider>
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
  clip: { position: 'absolute', left: 0, right: 0 },
  head: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 16 },
  detailsClip: { overflow: 'hidden' },
  details: { paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
})

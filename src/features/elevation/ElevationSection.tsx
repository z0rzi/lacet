import { StyleSheet, Text, View } from 'react-native'
import { useCoveredTop } from '../../card/coveredTop'
import type { SectionProps } from '../../card/sectionProps'
import { SettingsLongPress } from '../../card/SettingsLongPress'
import { useTheme } from '../../theme/useTheme'
import { ElevationGraph } from './ElevationGraph'
import { GRAPH_HEIGHT } from './graphGeometry'
import { graphLook } from './graphLook'

// The elevation graph of the route a card shows, with the walk's place on it while recording. A
// recording with no trail has no profile until its track has elevations: the plot is then empty.
export function ElevationSection(props: SectionProps) {
  const coveredTop = useCoveredTop()
  const { display } = props
  const puck = props.card === 'recording' && props.puck !== undefined ? props.puck : null
  return (
    <SettingsLongPress>
      {display ? <ElevationGraph display={display} puck={puck} coveredTop={coveredTop} /> : <EmptyGraph />}
    </SettingsLongPress>
  )
}

// The graph's plot with nothing on it, as tall as with a profile.
function EmptyGraph() {
  const { axis } = graphLook(useTheme())
  return (
    <View style={[styles.empty, { borderBottomColor: axis }]}>
      <Text numberOfLines={1} style={[styles.emptyText, { color: axis }]}>
        No elevation yet
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  empty: {
    height: GRAPH_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  emptyText: { fontSize: 13 },
})

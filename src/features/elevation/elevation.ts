import type { FeatureDeclaration } from '../feature'
import { GRAPH_HEIGHT } from './graphGeometry'

export const elevation = {
  code: 'elevation',
  name: 'Elevation',
  icon: 'trending-up-outline',
  description: 'The elevation graph, and the height climbed and descended.',
  hasSwitch: true,
  startsOn: true,
  fields: [],
  sections: [{ code: 'elevation-graph', name: 'Elevation graph', needs: 'elevation', headHeight: () => GRAPH_HEIGHT }],
} as const satisfies FeatureDeclaration

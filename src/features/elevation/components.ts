import type { FeatureComponents } from '../feature'
import { ElevationGraph } from './ElevationGraph'
import { GRAPH_HEIGHT } from './graphGeometry'

export const elevationComponents = {
  graph: { component: ElevationGraph, height: GRAPH_HEIGHT },
} satisfies FeatureComponents

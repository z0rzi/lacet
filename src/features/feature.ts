import type { Ionicons } from '@expo/vector-icons'
import type { ComponentType } from 'react'
import type { FieldDeclaration } from '../fields/field'

// A feature's icon, which stands for it wherever its fields show.
export type FeatureIcon = keyof typeof Ionicons.glyphMap

// What a feature is, declared as data in its own folder and gathered by the feature list (./index.ts).
// A declaration loads no component and no store, and imports no list, so anything may read it.
export interface FeatureDeclaration {
  code: string
  name: string
  icon: FeatureIcon
  description: string
  hasSwitch: boolean
  startsOn: boolean
  // The values it keeps on an activity, in the order the save form asks them.
  fields: readonly FieldDeclaration[]
}

// A feature's page is handed its feature, so it imports neither list.
export interface FeaturePageProps {
  feature: FeatureDeclaration
}

// A feature's own components, gathered by its folder's components file and, from there, by the
// components list (./components.ts).
export interface FeatureComponents {
  // Its settings page, which its row on the Features page opens, whether it is on or off.
  page: ComponentType<FeaturePageProps>
}

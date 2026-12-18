import type { Ionicons } from '@expo/vector-icons'
import type { SectionDeclaration } from '../card/section'
import type { FieldDeclaration } from '../fields/field'

// A feature's icon, which stands for it wherever its fields show.
export type FeatureIcon = keyof typeof Ionicons.glyphMap

// What a feature is, declared as data in its own folder and gathered by the feature list (./index.ts).
// A declaration loads no component and no store, and imports no list, so anything may read that list.
export interface FeatureDeclaration {
  code: string
  name: string
  icon: FeatureIcon
  description: string
  hasSwitch: boolean
  startsOn: boolean
  // The values it keeps on an activity, in the order the save form asks them.
  fields: readonly FieldDeclaration[]
  // The blocks it draws on the cards, whose components its folder's components file gives.
  sections: readonly SectionDeclaration[]
}

// A feature's page is handed its feature, so it imports neither list.
export interface FeaturePageProps {
  feature: FeatureDeclaration
}

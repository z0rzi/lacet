import type { FeatureComponents } from '../featureComponents'
import type { tags } from './tags'
import { TagsPage } from './TagsPage'
import { TagsSection } from './TagsSection'

export const tagsComponents = {
  page: TagsPage,
  sections: { tags: TagsSection },
} satisfies FeatureComponents<typeof tags>

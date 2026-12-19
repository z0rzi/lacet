import { PairNamesPage } from '../../namedChoices/PairNamesPage'
import type { FeaturePageProps } from '../feature'
import { tags } from './tags'

const [field] = tags.fields

export function TagsPage({ feature }: FeaturePageProps) {
  return <PairNamesPage feature={feature} pair={field.pair} emptyMessage="No tags yet. Add tags when you save an activity." />
}

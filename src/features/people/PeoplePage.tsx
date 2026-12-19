import { PairNamesPage } from '../../namedChoices/PairNamesPage'
import type { FeaturePageProps } from '../feature'
import { people } from './people'

const [field] = people.fields

export function PeoplePage({ feature }: FeaturePageProps) {
  return <PairNamesPage feature={feature} pair={field.pair} emptyMessage="No one yet. Add people when you save an activity." />
}

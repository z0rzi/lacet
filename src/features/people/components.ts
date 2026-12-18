import type { FeatureComponents } from '../featureComponents'
import type { people } from './people'
import { PeoplePage } from './PeoplePage'
import { PeopleSection } from './PeopleSection'

export const peopleComponents = {
  page: PeoplePage,
  sections: { people: PeopleSection },
} satisfies FeatureComponents<typeof people>

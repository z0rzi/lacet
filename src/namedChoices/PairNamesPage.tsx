import { useMemo } from 'react'
import type { FeatureDeclaration } from '../features/feature'
import { LINKS_FIELD_OF_PAIR, type NamedLinksPairCode } from '../fields/storedFields'
import { loggedNameChanges } from '../store/loggedNameChanges'
import { useNamedUses } from '../store/namedUses'
import { listedNames } from './nameChanges'
import { NamesPage } from './NamesPage'

// A feature's page of the names of its named-links pair: the names its store holds, their counts, and
// the pair's logged changes, each named as the pair's field calls one name.
export function PairNamesPage({
  feature,
  pair,
  emptyMessage,
}: {
  feature: FeatureDeclaration
  pair: NamedLinksPairCode
  emptyMessage: string
}) {
  const uses = useNamedUses(pair)
  const names = useMemo(() => listedNames(uses), [uses])
  const changes = useMemo(() => loggedNameChanges(pair), [pair])
  return (
    <NamesPage
      names={names}
      noun={LINKS_FIELD_OF_PAIR[pair].noun.one}
      icon={feature.icon}
      emptyMessage={emptyMessage}
      changes={changes}
    />
  )
}

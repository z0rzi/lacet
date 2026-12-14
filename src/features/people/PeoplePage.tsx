import { useMemo } from 'react'
import { listedNames, type NameChanges } from '../../namedChoices/nameChanges'
import { NamesPage } from '../../namedChoices/NamesPage'
import { deleteCompanion, mergeCompanions, renameCompanion } from '../../store/companionChanges'
import { useCompanionsStore } from '../../store/companionsStore'
import type { FeaturePageProps } from '../feature'

const CHANGES: NameChanges = { rename: renameCompanion, merge: mergeCompanions, remove: deleteCompanion }

export function PeoplePage({ feature }: FeaturePageProps) {
  const companions = useCompanionsStore((s) => s.companions)
  const names = useMemo(() => listedNames(companions), [companions])
  return (
    <NamesPage
      names={names}
      noun="companion"
      icon={feature.icon}
      emptyMessage="No one yet. Add people when you save an activity."
      changes={CHANGES}
    />
  )
}

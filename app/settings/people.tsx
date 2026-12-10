import { useMemo } from 'react'
import { deleteCompanion, mergeCompanions, renameCompanion } from '../../src/companions/companionChanges'
import { featureInfo } from '../../src/features/features'
import { listedNames, type NameChanges } from '../../src/namedChoices/nameChanges'
import { NamesPage } from '../../src/namedChoices/NamesPage'
import { useCompanionsStore } from '../../src/store/companionsStore'

const CHANGES: NameChanges = { rename: renameCompanion, merge: mergeCompanions, remove: deleteCompanion }

export default function PeopleScreen() {
  const companions = useCompanionsStore((s) => s.companions)
  const names = useMemo(() => listedNames(companions), [companions])
  return (
    <NamesPage
      names={names}
      noun="companion"
      icon={featureInfo('people').icon}
      emptyMessage="No one yet. Add people when you save an activity."
      changes={CHANGES}
    />
  )
}

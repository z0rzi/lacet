import { useMemo, type ReactNode } from 'react'
import { useRouter } from 'expo-router'
import { hasFeaturePage } from '../features/components'
import { OpenSettingsContext } from './SettingsLongPress'
import { sectionFeature, type SectionCode } from './sections'

// Tells what it holds where the settings of a section are: its feature's own page, or the Features page
// at the feature's row when it has none.
export function SectionSettings({ section, children }: { section: SectionCode; children: ReactNode }) {
  const router = useRouter()
  const feature = sectionFeature(section)
  const open = useMemo(
    () => feature && (() => router.push(hasFeaturePage(feature) ? `/settings/${feature}` : `/settings/features?feature=${feature}`)),
    [feature, router],
  )
  return <OpenSettingsContext.Provider value={open}>{children}</OpenSettingsContext.Provider>
}

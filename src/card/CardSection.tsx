import { ErrorBoundary } from '../components/ErrorBoundary'
import { SECTION_COMPONENTS } from './sectionComponents'
import { cardSubject, type SectionProps } from './sectionProps'
import { SectionSettings } from './SectionSettings'
import type { SectionCode } from './sections'

const drawNothing = () => null

// One section of a card, in its own error boundary: one that threw draws nothing, and is tried again
// when another subject is shown.
export function CardSection({ section, ...props }: SectionProps & { section: SectionCode }) {
  const { card, id } = cardSubject(props)
  const Section = SECTION_COMPONENTS[section]
  return (
    <ErrorBoundary
      fallback={drawNothing}
      log={{ level: 'warn', message: 'section failed to render', detail: { section, card } }}
      retryOn={`${section} ${card} ${id}`}
    >
      <SectionSettings section={section}>
        <Section {...props} />
      </SectionSettings>
    </ErrorBoundary>
  )
}

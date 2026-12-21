import { CardAction } from './CardAction'
import { useEditCard } from './cardEditing'
import { CardSection } from './CardSection'
import type { SectionProps } from './sectionProps'
import { useCardSections } from './useCardSections'

// What a card draws under its title: its sections but the head, siblings spaced by the card's details,
// so one that draws nothing takes no room, then the way to arrange them.
export function CardSections(props: SectionProps) {
  const { sections } = useCardSections(props)
  const edit = useEditCard()
  return (
    <>
      {sections.map((section) => (
        <CardSection key={section} section={section} {...props} />
      ))}
      <CardAction label="Edit" onPress={edit} />
    </>
  )
}

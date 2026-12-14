import type { EnumField } from '../components/enumField'
import type { AppColors } from '../theme/colors'
import type { StarsFieldDeclaration } from './field'
import { readEnumValue, type SomeEnumField } from './enumValue'

// What a badge row draws of one value: the text it shows, the text a screen reader speaks, and its
// colour in the theme. `key` tells it from the other badges of its row.
export interface Badge {
  key: string
  text: string
  spoken: string
  color: (colors: AppColors) => string
}

// An enum value's badge: its field's label, spoken the same, in its field's colour for the value.
export function enumBadge<T extends string>(field: EnumField<T>, value: T): Badge {
  const text = field.label(value)
  return { key: field.name, text, spoken: text, color: (colors) => field.color(value, colors) }
}

// The badge of the value a stored code names in a field whose type it keeps to itself, or none for a
// code the field does not know.
export function readEnumBadge(field: SomeEnumField, code: string): Badge | null {
  return field.open((typed) => {
    const known = readEnumValue(typed, code)
    return known === null ? null : enumBadge(typed, known)
  })
}

// A count of stars' badge: `shown` then a star, spoken as given, in the rating colour, keyed by its
// field's label as an enum value's badge is by its field's name.
function countOfStarsBadge(field: StarsFieldDeclaration, shown: string, spoken: string): Badge {
  return { key: field.label, text: `${shown} ★`, spoken, color: (colors) => colors.rating }
}

// A rating's badge: the count then a star, "4 ★", spoken "rated 4 out of 5".
export function starsBadge(field: StarsFieldDeclaration, stars: number): Badge {
  return countOfStarsBadge(field, `${stars}`, `rated ${stars} out of ${field.value.count}`)
}

// A trail's average of its family's ratings: to one decimal, a whole one included, "4.0 ★", spoken
// "rated 4.0 out of 5 on average".
export function averageStarsBadge(field: StarsFieldDeclaration, average: number): Badge {
  const shown = average.toFixed(1)
  return countOfStarsBadge(field, shown, `rated ${shown} out of ${field.value.count} on average`)
}

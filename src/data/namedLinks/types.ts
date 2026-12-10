// A name of a named-links pair (a companion), with the start of each activity it is linked to: how
// many activities it was on, and when.
export interface NamedUses {
  id: number
  name: string
  activityStarts: number[]
}

// What a rename did: the name is renamed, or another name of the pair already holds its key.
export type RenameOutcome = { kind: 'renamed' } | { kind: 'taken'; id: number }

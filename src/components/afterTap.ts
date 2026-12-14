// What a choice holds after a tap on one of its values: a tap on the value chosen clears it, a tap
// on any other chooses that one.
export function afterTap<T>(chosen: T | null, tapped: T): T | null {
  return tapped === chosen ? null : tapped
}

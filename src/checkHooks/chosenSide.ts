import { ownersData, type DataSide } from '../data/side/sides'
import { checkCopyIn, openCopy } from './checkCopies'

// The side of the data a build with check hooks opens: the check copy while one is open, the owner's
// data otherwise. Synchronous: the database opens as its module loads, and the side is known by then.
export function chosenSide(): DataSide {
  const copy = openCopy()
  return copy ? checkCopyIn(copy.path) : ownersData
}

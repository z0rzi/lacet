import { reloadAppAsync } from 'expo'
import { openedSide } from '../data/side/openedSide'
import { openCopy, throwCopyAway } from './checkCopies'

// Restarts the app's JavaScript in place, through its normal launch, which opens the side now chosen.
// When it cannot, an app on the owner's data stays there at its next launch too: a copy left open would
// take that launch from a recording the owner starts until then.
export async function restartOnOtherSide(): Promise<void> {
  try {
    await reloadAppAsync('the app changes sides')
  } catch (error) {
    if (openedSide.name === 'owner' && openCopy()) throwCopyAway(Date.now(), 'agent')
    throw error
  }
}

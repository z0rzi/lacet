import { showToast } from '../components/toast'
import { errorClass, logEvent } from '../log'
import { markOwnerTookBack } from './checkCopies'
import { stopFakePosition } from './fakePosition'
import { goBackToOwnersData } from './goBack'
import { publishSide } from './publishedSide'
import { restartOnOtherSide } from './restart'

// What the owner did to take it back.
type Asked = 'tag' | 'unplugged'

// Gives the owner their phone as soon as they act, before the app goes back: no agent sends anything more,
// and the position is the real one. A failure never stops the way back.
export function freePhoneFromAgent(): void {
  try {
    markOwnerTookBack(Date.now())
  } catch (error) {
    logEvent('warn', 'hooks', "the phone was not marked as the owner's", { errorClass: errorClass(error) })
  }
  publishSide()
  stopFakePosition()
}

let underWay: Promise<void> | null = null

async function goBackAndRestart(asked: Asked): Promise<void> {
  logEvent('info', 'hooks', 'the owner takes the phone back', { asked })
  if (asked === 'tag') freePhoneFromAgent()
  try {
    await goBackToOwnersData('owner')
    await restartOnOtherSide()
  } catch (error) {
    logEvent('error', 'error', "the way back to the owner's data failed", { errorClass: errorClass(error) })
    showToast('On Foot could not go back to your data. Tap again, or close it and open it again.')
  }
}

// The app goes back to the owner's data at the owner's hand, by the tag's button or by opening the app
// unplugged, which has freed the phone as it was opened. It ends the agent's reservation. Never
// rejects; a tap while it is under way does nothing more.
export function takePhoneBack(asked: Asked): Promise<void> {
  underWay ??= goBackAndRestart(asked).finally(() => {
    underWay = null
  })
  return underWay
}

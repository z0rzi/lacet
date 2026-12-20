import { stopMockPosition } from '../../modules/check-hooks'
import { errorClass, logEvent } from '../log'

// Puts a phone that is the owner's again back on real GPS, once the side is published as theirs: a walk
// sends a position only while the copy is, so one sent just before is stopped too. A failure never stops
// the way back.
export function stopFakePosition(): void {
  try {
    logEvent('info', 'hooks', 'fake position stopped', { wasRunning: stopMockPosition() })
  } catch (error) {
    logEvent('warn', 'hooks', 'fake position not stopped', { errorClass: errorClass(error) })
  }
}

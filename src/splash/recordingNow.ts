import { activitiesRepository } from '../data/activities'
import { recordingPhase, type RecordingPhase } from '../recording/recordingPhase'

// Where the recording stands, read from the database: as the app launches, the recording store does not
// hold the session yet, and never does when the resume fails.
export async function recordingNow(): Promise<RecordingPhase> {
  return recordingPhase(await activitiesRepository.getActiveSession())
}

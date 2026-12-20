import { activitiesRepository } from '../data/activities'
import type { ActivityFormFields, RecordingSession, TrackPoint } from '../data/activities/types'
import { buildNewActivityInput, groupPointsBySegment } from '../data/activities/mapping'
import { savedFieldValues, type EnteredValues } from '../fields/fields'
import type { FieldValues } from '../fields/storedFields'
import { usePreferencesStore } from '../settings/preferencesStore'
import type { Sport } from '../sport/sport'
import { useMapStore } from '../store/mapStore'
import { currentAlongTrailId } from './currentAlongTrail'
import { changeSport, finishRecording, linkTrailForSave, promptForStart, startRecording, type CaptureGate, type CaptureRefusal, type SessionChange, type SheetStartTrigger, type StartTrigger } from './recordingController'

// The recording's steps as they meet the map and its sheets: what a start does to the map's view,
// which sport becomes the last one used, which trail a stop links, which fields a save starts from,
// and what it shows.

// A recording started over an activity view replaces it; a shown trail stays, as the followed trail.
export async function startFromMap<Refusal extends string>(
  gate: CaptureGate<Refusal>,
  sport: Sport,
  company: readonly string[],
  trigger: StartTrigger,
): Promise<'started' | 'already-active' | Refusal> {
  const result = await startRecording(gate, sport, company, trigger)
  if (result === 'started') useMapStore.getState().endActivityView()
  return result
}

// The start sheet's start, by "Start now" or by its countdown: the sport chosen becomes the last sport
// used.
export async function startFromSheet(
  sport: Sport,
  company: readonly string[],
  trigger: SheetStartTrigger,
): Promise<'started' | 'already-active' | CaptureRefusal> {
  const result = await startFromMap(promptForStart, sport, company, trigger)
  if (result === 'started') usePreferencesStore.getState().setLastSport(sport)
  return result
}

// The title line's sheet: the sport the recording is changed to becomes the last sport used.
export async function changeSportFromSheet(sport: Sport): Promise<SessionChange> {
  const result = await changeSport(sport)
  if (result === 'changed') usePreferencesStore.getState().setLastSport(sport)
  return result
}

// The activity is linked to the trail the recording followed, the one shown when it stops.
export function stopForSave(): Promise<void> {
  return linkTrailForSave(currentAlongTrailId())
}

export interface LoadedRecording {
  session: RecordingSession
  segments: TrackPoint[][]
}

// The recording as a save builds it: the session and its points, one list a segment. None once the
// recording has ended.
export async function loadRecording(): Promise<LoadedRecording | null> {
  const session = await activitiesRepository.getActiveSession()
  if (!session) return null
  return { session, segments: groupPointsBySegment(await activitiesRepository.getSessionPoints(session.id)) }
}

// What the recording already knows of its activity's fields, which the save form opens with: its
// company, under the companions' field.
export function sessionFields(session: RecordingSession): EnteredValues {
  return { people: session.company }
}

// The field values of a save with nothing entered: what the recording knows, each while its feature
// is on.
export function fieldsWithNothingEntered(session: RecordingSession): FieldValues {
  return savedFieldValues(sessionFields(session), usePreferencesStore.getState().featureSwitches)
}

// Saves the recording as an activity, ends it, and shows the new activity on the map; answers its id.
export async function saveRecording({ session, segments }: LoadedRecording, fields: ActivityFormFields): Promise<number> {
  const activityId = await finishRecording(session, buildNewActivityInput(session, segments, fields))
  useMapStore.getState().select('activity', activityId)
  return activityId
}

// The save form's save: the sport the activity is saved with becomes the last sport used.
export async function saveFromForm(recording: LoadedRecording, fields: ActivityFormFields): Promise<number> {
  const activityId = await saveRecording(recording, fields)
  usePreferencesStore.getState().setLastSport(fields.sport)
  return activityId
}

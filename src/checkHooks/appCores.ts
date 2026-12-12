import { deleteActivity } from '../activities/deleteActivity'
import { deleteCompanion } from '../features/people/companionChanges'
import { showActivity } from '../activities/showActivity'
import { installedBuild } from '../log'
import { useOfflineStore } from '../map/offline/offlineStore'
import { mapMode } from '../map/mapMode'
import type { OfflineController } from '../map/provider/types'
import { loadRecording, saveRecording, startFromMap, stopForSave } from '../recording/mapRecording'
import { checkForCapture, discardRecording, pauseRecording, resumeRecording } from '../recording/recordingController'
import { currentRecordingPhase, useRecordingStore } from '../recording/recordingStore'
import { useActivitiesStore } from '../store/activitiesStore'
import { useCompanionsStore } from '../store/companionsStore'
import { launchDecided, useMapStore } from '../store/mapStore'
import { useTrailsStore } from '../store/trailsStore'
import { deleteTrail } from '../trails/deleteTrail'
import { importTrail } from '../trails/importTrail'
import { showTrail } from '../trails/showTrail'
import { agentSessionRecord } from './agentSession'
import { fileUri, hookFolderPath } from './hookFolder'
import type { Cores } from './hooks'
import { stillLoading } from './readiness'
import { takeSnapshot } from './snapshot'
import type { Loading } from './reply'

// The app's cores for the hooks; a trail's delete takes the map's offline controller, as the screen's does.
export function appCores(controller: OfflineController): Cores {
  return {
    readState: () => {
      const { selection, followMode } = useMapStore.getState()
      const recording = currentRecordingPhase()
      return {
        selection,
        mapMode: mapMode({ recording: recording !== 'idle', selection }),
        followMode,
        recording,
        build: installedBuild(),
      }
    },
    recordingPhase: currentRecordingPhase,
    listed: (kind) => {
      switch (kind) {
        case 'trail':
          return useTrailsStore.getState().trails
        case 'activity':
          return useActivitiesStore.getState().activities
        case 'companion':
          return useCompanionsStore.getState().companions
      }
    },
    showTrail,
    showActivity,
    clearSelection: () => useMapStore.getState().clearSelection(),
    takeSnapshot,
    deleteItem: async (kind, id) => {
      switch (kind) {
        case 'trail':
          await deleteTrail(controller, id)
          return
        case 'activity':
          return deleteActivity(id)
        case 'companion':
          return deleteCompanion(id)
      }
    },
    importTrail: async ({ file, name, difficulty, sport }) =>
      importTrail({ uri: fileUri(`${hookFolderPath()}/${file}`), name, difficulty, sport }),
    liveSession: () => {
      const { session } = useRecordingStore.getState()
      return session && { id: session.id, paused: session.pausedAt != null }
    },
    agentSession: agentSessionRecord,
    startRecording: (sport) => startFromMap(checkForCapture, sport, 'check-hook'),
    pauseRecording,
    resumeRecording: () => resumeRecording(checkForCapture),
    discardRecording,
    stopForSave,
    loadRecording,
    // The companions follow the activities on their own; the save waits for them, as a trail's
    // import waits for the trails, so cleanup reads the companions this save named.
    saveRecording: async (recording, fields) => {
      const id = await saveRecording(recording, fields)
      await useCompanionsStore.getState().loadCompanions()
      return id
    },
  }
}

export function loadingNow(): Loading[] {
  return stillLoading({
    launchResolved: launchDecided(useMapStore.getState()),
    trails: useTrailsStore.getState().loaded,
    activities: useActivitiesStore.getState().loaded,
    companions: useCompanionsStore.getState().loaded,
    offlinePacks: useOfflineStore.getState().loaded,
    resumeSettled: useRecordingStore.getState().resumeSettled,
  })
}

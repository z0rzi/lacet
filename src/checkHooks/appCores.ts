import { deleteActivity } from '../activities/deleteActivity'
import { showActivity } from '../activities/showActivity'
import { openedSide } from '../data/side/openedSide'
import { installedBuild } from '../log'
import { useOfflineStore } from '../map/offline/offlineStore'
import { mapMode } from '../map/mapMode'
import type { OfflineController } from '../map/provider/types'
import { fieldsWithNothingEntered, loadRecording, saveRecording, startFromMap, stopForSave } from '../recording/mapRecording'
import { checkForCapture, discardRecording, pauseRecording, resumeRecording } from '../recording/recordingController'
import { currentRecordingPhase, useRecordingStore } from '../recording/recordingStore'
import { useActivitiesStore } from '../store/activitiesStore'
import { NAMES_STORES } from '../store/namesStore'
import { launchDecided, useMapStore } from '../store/mapStore'
import { useTrailsStore } from '../store/trailsStore'
import { deleteTrail } from '../trails/deleteTrail'
import { importTrail } from '../trails/importTrail'
import { showTrail } from '../trails/showTrail'
import { agentSessionRecord, liveSession } from './agentSession'
import { fileUri } from './fileUri'
import { goBackToOwnersData } from './goBack'
import { hookFolderPath } from './hookFolder'
import type { Cores } from './hooks'
import { keptCopyTimes, leftOnCopy, recoverActivity } from './keptCopies'
import { makeCheckCopy } from './makeCopy'
import { prepareLaunch } from './preparedLaunch'
import { publishSide } from './publishedSide'
import { stillLoading } from './readiness'
import { takeSnapshot } from './snapshot'
import type { Loading } from './reply'

// The app's cores for the hooks; a trail's delete takes the map's offline controller, as the
// screen's does, and so does the copy, which lists the owner's offline maps.
export function appCores(controller: OfflineController): Cores {
  return {
    side: () => openedSide.name,
    publishSide,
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
      }
    },
    showTrail,
    showActivity,
    clearSelection: () => useMapStore.getState().clearSelection(),
    takeSnapshot,
    makeCheckCopy: () => makeCheckCopy(controller),
    goBackToOwnersData,
    keptCopyTimes,
    leftOnCopy,
    recoverActivity,
    deleteItem: async (kind, id) => {
      switch (kind) {
        case 'trail':
          await deleteTrail(controller, id)
          return
        case 'activity':
          return deleteActivity(id)
      }
    },
    importTrail: async ({ file, name, difficulty, sport }) =>
      importTrail({ uri: fileUri(`${hookFolderPath()}/${file}`), name, difficulty, sport }),
    liveSession,
    agentSession: agentSessionRecord,
    startRecording: (sport, company) => startFromMap(checkForCapture, sport, company, 'check-hook'),
    pauseRecording,
    resumeRecording: () => resumeRecording(checkForCapture),
    discardRecording,
    stopForSave,
    loadRecording,
    fieldsWithNothingEntered,
    saveRecording,
    prepareLaunch,
  }
}

export function loadingNow(): Loading[] {
  return stillLoading({
    launchResolved: launchDecided(useMapStore.getState()),
    trails: useTrailsStore.getState().loaded,
    activities: useActivitiesStore.getState().loaded,
    namesLoaded: (pair) => NAMES_STORES[pair].getState().loaded,
    offlinePacks: useOfflineStore.getState().loaded,
    resumeSettled: useRecordingStore.getState().resumeSettled,
  })
}

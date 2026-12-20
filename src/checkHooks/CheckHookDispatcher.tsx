import { useEffect, useRef } from 'react'
import { usePathname } from 'expo-router'
import { addCheckHookListener } from '../../modules/check-hooks'
import { useOfflineController } from '../map/provider'
import { holdReadinessBack } from '../splash'
import { appCores, loadingNow } from './appCores'
import { createDispatcher, deliverReply } from './dispatcher'
import { HOOKS } from './hooks'
import { deleteOldCopies } from './keptCopies'
import { removeLeftoverMaps } from './offlineMaps'
import { takePreparedHold } from './preparedLaunch'
import { keepSidePublished } from './publishedSide'
import { restartOnOtherSide } from './restart'
import { goBackOnceOpenedUnplugged } from './unpluggedOpening'

// Mounted outside the launch gate, so it answers `not-ready` from the app's first render, and before
// it, so that in a new process a prepared launch is held back before the gate says the app is ready.
// Mounted beside the database error screen too, so the way back is open from a copy that does not open.
export function CheckHookDispatcher({ databaseError }: { databaseError?: string }) {
  const pathname = usePathname()
  const controller = useOfflineController()
  const screen = useRef(pathname)

  useEffect(() => {
    screen.current = pathname
  }, [pathname])

  useEffect(() => holdReadinessBack(takePreparedHold()), [])

  useEffect(() => keepSidePublished({ databaseOpened: databaseError === undefined }), [databaseError])

  useEffect(() => goBackOnceOpenedUnplugged({ databaseOpened: databaseError === undefined }), [databaseError])

  useEffect(() => void removeLeftoverMaps(), [])

  useEffect(deleteOldCopies, [])

  useEffect(() => {
    const dispatch = createDispatcher({
      hooks: HOOKS,
      cores: appCores(controller),
      app: () => ({ screen: screen.current, loading: loadingNow(), databaseError }),
    })
    // The dispatcher answers every request and never rejects; a reply that throws is logged.
    const sub = addCheckHookListener((request, reply) => void deliverReply(dispatch(request), reply, restartOnOtherSide))
    return () => sub.remove()
  }, [controller, databaseError])

  return null
}

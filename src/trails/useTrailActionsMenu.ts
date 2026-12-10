import { useCallback } from 'react'
import { useTrailsStore } from '../store/trailsStore'
import type { Trail, TrailSummary } from '../data/trails/types'
import type { MenuAnchor } from '../components/ActionsMenu'
import { useActionsMenuTarget } from '../components/useActionsMenuTarget'
import { showToast } from '../components/toast'
import { errorClass, logEvent } from '../log'

const LOAD_FAILURE_TOAST = 'Could not open the trail'

// A list row holds only the trail's summary, and its ⋮ menu needs the whole trail (start point,
// bounds for the offline map), so opening the menu reads the trail first. The trail stays the
// target once the menu closes, so the offline layer chooser it opened keeps its trail, and is
// dropped once the trail leaves the list.
export function useTrailActionsMenu(trails: TrailSummary[]) {
  const { target, open: show, closeMenu } = useActionsMenuTarget<Trail>(trails)

  const open = useCallback((summary: TrailSummary, anchor: MenuAnchor) => {
    void useTrailsStore.getState().getTrail(summary.id).then(
      (trail) => {
        if (trail == null) {
          logEvent('warn', 'error', 'trail not found for its actions menu', { id: summary.id })
          showToast(LOAD_FAILURE_TOAST)
          return
        }
        show(trail, anchor)
      },
      (error: unknown) => {
        logEvent('error', 'error', 'loading the trail for its actions menu failed', { id: summary.id, errorClass: errorClass(error) })
        showToast(LOAD_FAILURE_TOAST)
      },
    )
  }, [show])

  return { target, open, closeMenu }
}

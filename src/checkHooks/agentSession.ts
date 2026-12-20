import { settingsStorage } from '../data/settings/settingsStorage'
import { useRecordingStore } from '../recording/recordingStore'
import type { AgentSessionRecord, LiveSession } from './hook'

const KEY = 'onfoot-agent-session'

// The one id a recording can have at a time (the sessions table holds one row), and session ids are
// never reused, so a kept id left by a save through the screen matches no later session. Read and
// written directly, not through a store: only the hooks read it, and a hook's reply waits for its
// write.
export const agentSessionRecord: AgentSessionRecord = {
  read: async () => {
    const value = Number(await settingsStorage.getItem(KEY))
    return Number.isInteger(value) && value > 0 ? value : null
  },
  keep: (sessionId) => settingsStorage.setItem(KEY, String(sessionId)),
  drop: () => settingsStorage.removeItem(KEY),
}

export function liveSession(): LiveSession | null {
  const { session } = useRecordingStore.getState()
  return session && { id: session.id, paused: session.pausedAt != null }
}

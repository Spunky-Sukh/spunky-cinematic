import { useSyncExternalStore } from 'react'
import { EMPTY_SNAPSHOT, type RoomSession, type SessionSnapshot } from './session'

/**
 * The one active room session, kept outside React so StrictMode remounts and
 * route changes never tear down (or double-create) the PeerJS connection.
 */
let current: RoomSession | null = null
const listeners = new Set<() => void>()

export function setSession(s: RoomSession | null) {
  if (current && current !== s) current.leave()
  current = s
  listeners.forEach((l) => l())
}

export function useSession(): RoomSession | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}

const noop = () => () => {}

export function useSnapshot(s: RoomSession | null): SessionSnapshot {
  return useSyncExternalStore(s ? s.subscribe : noop, s ? s.getSnapshot : () => EMPTY_SNAPSHOT)
}

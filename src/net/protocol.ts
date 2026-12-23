import type { BoardView, Cell, Progress } from '../game/engine'

export type RoomMode = 'duel' | 'party'
export type EndMode = 'all' | 'timer'
export type Phase = 'lobby' | 'picking' | 'playing' | 'results'

export interface RoomConfig {
  endMode: EndMode
  timerSec: number
}

export const TIMER_OPTIONS = [60, 120, 180, 300]
export const DEFAULT_CONFIG: RoomConfig = { endMode: 'all', timerSec: 180 }
export const MAX_PLAYERS: Record<RoomMode, number> = { duel: 2, party: 8 }
export const EMOJIS = ['👏', '😂', '😱', '🔥', '🤔', '🍿'] as const

/** Things a player asks the host to do. */
export type Action =
  | { t: 'start' }
  | { t: 'config'; config: RoomConfig }
  | { t: 'setMovie'; movie: string; hint: string }
  | { t: 'letter'; l: string }
  | { t: 'full'; text: string }
  | { t: 'surrender' }
  | { t: 'endRound' }
  | { t: 'next' }
  | { t: 'raiseHand'; up: boolean }
  | { t: 'transfer'; to: string }
  | { t: 'emoji'; e: string }

export type ClientMsg = { t: 'join'; token: string; name: string } | { t: 'act'; a: Action } | { t: 'ping' }

export interface Reaction {
  id: string
  from: string
  e: string
}

export type ServerMsg =
  | { t: 'state'; view: ClientView }
  | { t: 'emoji'; r: Reaction }
  | { t: 'error'; message: string; fatal: boolean }
  | { t: 'ping' }

export interface PublicPlayer {
  id: string
  name: string
  color: number
  connected: boolean
  score: number
  handRaised: boolean
}

export interface RoundResult {
  movies: { giverId: string; forId: string | null; movie: string; hint: string }[]
  deltas: Record<string, number>
  solveOrder: string[]
}

/** Everything one player is allowed to see. Built by the host for each player separately. */
export interface ClientView {
  code: string
  mode: RoomMode
  myId: string
  adminId: string
  players: PublicPlayer[]
  config: RoomConfig
  phase: Phase
  round: number
  giverId: string | null
  nextGiverId: string | null
  submitted: string[]
  myBoard: BoardView | null
  myMovie: { movie: string; hint: string } | null
  progress: Record<string, Progress>
  giverMasks: Record<string, Cell[]> | null
  results: RoundResult | null
  timeLeftMs: number | null
}

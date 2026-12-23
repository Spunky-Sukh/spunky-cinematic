import {
  createBoard,
  guessFull,
  guessLetter,
  isFinished,
  normalizeMovie,
  progressOf,
  surrender,
  timeUp,
  toView,
  validateMovie,
  type Board,
} from '../game/engine'
import { GIVER_PER_SOLVER, solvePoints } from '../game/scoring'
import {
  MAX_PLAYERS,
  TIMER_OPTIONS,
  type Action,
  type ClientView,
  type Phase,
  type RoomConfig,
  type RoomMode,
  type RoundResult,
} from './protocol'

interface PlayerRec {
  id: string
  name: string
  color: number
  connected: boolean
  score: number
  handRaised: boolean
}

type JoinResult = { ok: true } | { ok: false; message: string }

/**
 * The authoritative room state. Lives only in the host's browser.
 * Guests send Actions; the host validates and applies them, then calls onChange
 * so the session can send each player their own filtered view.
 */
export class RoomHost {
  readonly code: string
  readonly mode: RoomMode
  readonly adminId: string
  config: RoomConfig
  players: PlayerRec[] = []
  phase: Phase = 'lobby'
  round = 0
  giverId: string | null = null
  nextGiverId: string | null = null
  /** Movies by giver id. */
  movies = new Map<string, { movie: string; hint: string }>()
  /** Boards by guesser id. */
  boards = new Map<string, Board>()
  /** guesser id -> giver id */
  boardGiver = new Map<string, string>()
  solveOrder: string[] = []
  deltas: Record<string, number> = {}
  deadline: number | null = null
  onChange: () => void = () => {}

  constructor(code: string, mode: RoomMode, config: RoomConfig, admin: { id: string; name: string }) {
    this.code = code
    this.mode = mode
    this.config = config
    this.adminId = admin.id
    this.addPlayer(admin.id, admin.name)
  }

  private player(id: string) {
    return this.players.find((p) => p.id === id)
  }

  private nextColor() {
    for (let c = 0; c < 8; c++) if (!this.players.some((p) => p.color === c)) return c
    return this.players.length % 8
  }

  addPlayer(id: string, name: string): JoinResult {
    const existing = this.player(id)
    if (existing) {
      existing.connected = true
      existing.name = name || existing.name
      this.onChange()
      return { ok: true }
    }
    if (this.players.length >= MAX_PLAYERS[this.mode]) {
      return { ok: false, message: `This room is full (${MAX_PLAYERS[this.mode]} players max).` }
    }
    if (this.mode === 'duel' && this.phase !== 'lobby') {
      return { ok: false, message: 'This duel has already started.' }
    }
    this.players.push({ id, name, color: this.nextColor(), connected: true, score: 0, handRaised: false })
    this.onChange()
    return { ok: true }
  }

  setConnected(id: string, connected: boolean) {
    const p = this.player(id)
    if (!p || p.connected === connected) return
    p.connected = connected
    if (!connected) {
      p.handRaised = false
      if (this.mode === 'party' && this.phase === 'picking' && this.giverId === id) {
        this.giverId = this.adminId
        this.movies.clear()
      }
      if (this.nextGiverId === id) this.nextGiverId = null
      if (this.phase === 'lobby' && id !== this.adminId) {
        this.players = this.players.filter((x) => x.id !== id)
      }
    }
    this.checkRoundEnd()
    this.onChange()
  }

  private isGiverOrAdmin(id: string) {
    return id === this.adminId || id === this.giverId
  }

  /** Apply an action. Returns an error message, or null on success. */
  handle(id: string, a: Action): string | null {
    const me = this.player(id)
    if (!me) return 'You are not in this room.'
    const err = this.apply(id, a)
    if (!err) this.onChange()
    return err
  }

  private apply(id: string, a: Action): string | null {
    switch (a.t) {
      case 'config': {
        if (id !== this.adminId) return 'Only the admin can change settings.'
        if (this.phase !== 'lobby') return 'Settings are locked once the game starts.'
        const timerSec = TIMER_OPTIONS.includes(a.config.timerSec) ? a.config.timerSec : this.config.timerSec
        this.config = { endMode: a.config.endMode === 'timer' ? 'timer' : 'all', timerSec }
        return null
      }
      case 'start': {
        if (id !== this.adminId) return 'Only the admin can start.'
        if (this.phase !== 'lobby') return null
        const online = this.players.filter((p) => p.connected)
        if (this.mode === 'duel' && online.length < 2) return 'Waiting for your opponent to join.'
        if (this.mode === 'party' && online.length < 2) return 'You need at least 2 players.'
        this.giverId = this.mode === 'party' ? this.adminId : null
        this.startPicking()
        return null
      }
      case 'setMovie': {
        if (this.phase !== 'picking') return 'You cannot set a movie right now.'
        if (this.mode === 'party' && id !== this.giverId) return 'Only the movie giver can set the movie.'
        const invalid = validateMovie(a.movie)
        if (invalid) return invalid
        this.movies.set(id, { movie: normalizeMovie(a.movie), hint: (a.hint ?? '').trim().slice(0, 40) })
        this.maybeBeginPlay()
        return null
      }
      case 'letter':
      case 'full':
      case 'surrender': {
        if (this.phase !== 'playing') return null
        const b = this.boards.get(id)
        if (!b || isFinished(b)) return null
        let next: Board
        if (a.t === 'letter') next = guessLetter(b, String(a.l)).board
        else if (a.t === 'full') next = guessFull(b, String(a.text)).board
        else next = surrender(b)
        this.boards.set(id, next)
        if (next.status === 'won' && b.status !== 'won') this.award(id)
        this.checkRoundEnd()
        return null
      }
      case 'endRound': {
        if (this.phase !== 'playing') return null
        if (this.mode === 'duel' || !this.isGiverOrAdmin(id)) return 'Only the giver or admin can end the round.'
        this.endRound()
        return null
      }
      case 'next': {
        if (this.phase !== 'results') return null
        if (this.mode === 'party') {
          if (!this.isGiverOrAdmin(id)) return 'Only the giver or admin can start the next round.'
          let g = this.nextGiverId ?? this.giverId
          if (!g || !this.player(g)?.connected) g = this.adminId
          this.giverId = g
          this.nextGiverId = null
          const gp = this.player(g)
          if (gp) gp.handRaised = false
        }
        this.startPicking()
        return null
      }
      case 'raiseHand': {
        if (this.mode !== 'party') return null
        if (id === this.giverId) return null
        this.player(id)!.handRaised = !!a.up
        return null
      }
      case 'transfer': {
        if (this.mode !== 'party') return null
        if (!this.isGiverOrAdmin(id)) return 'Only the giver or admin can pass the movie.'
        const target = this.player(a.to)
        if (!target || !target.connected) return 'That player is not available.'
        target.handRaised = false
        if (this.phase === 'playing') {
          this.nextGiverId = target.id === this.giverId ? null : target.id
        } else {
          this.giverId = target.id
          this.nextGiverId = null
          if (this.phase === 'picking') this.movies.clear()
        }
        return null
      }
      case 'emoji':
        return null // handled by the session (broadcast only)
    }
  }

  private startPicking() {
    this.phase = 'picking'
    this.round += 1
    this.movies.clear()
    this.boards.clear()
    this.boardGiver.clear()
    this.solveOrder = []
    this.deltas = {}
    this.deadline = null
  }

  private maybeBeginPlay() {
    if (this.mode === 'duel') {
      const [a, b] = this.players
      if (!a || !b || !this.movies.has(a.id) || !this.movies.has(b.id)) return
      const ma = this.movies.get(a.id)!
      const mb = this.movies.get(b.id)!
      this.boards.set(a.id, createBoard(mb.movie, mb.hint))
      this.boardGiver.set(a.id, b.id)
      this.boards.set(b.id, createBoard(ma.movie, ma.hint))
      this.boardGiver.set(b.id, a.id)
    } else {
      const giver = this.giverId!
      const m = this.movies.get(giver)
      if (!m) return
      for (const p of this.players) {
        if (p.id === giver || !p.connected) continue
        this.boards.set(p.id, createBoard(m.movie, m.hint))
        this.boardGiver.set(p.id, giver)
      }
      if (this.boards.size === 0) {
        this.movies.clear()
        return
      }
    }
    this.phase = 'playing'
    this.deadline =
      this.mode === 'party' && this.config.endMode === 'timer' ? Date.now() + this.config.timerSec * 1000 : null
  }

  private addPoints(id: string, pts: number) {
    const p = this.player(id)
    if (!p || pts === 0) return
    p.score += pts
    this.deltas[id] = (this.deltas[id] ?? 0) + pts
  }

  private award(guesserId: string) {
    const first = this.solveOrder.length === 0
    this.solveOrder.push(guesserId)
    this.addPoints(guesserId, solvePoints(first))
    if (this.mode === 'party') {
      const giver = this.boardGiver.get(guesserId)
      if (giver) this.addPoints(giver, GIVER_PER_SOLVER)
    }
  }

  private checkRoundEnd() {
    if (this.phase !== 'playing') return
    const active = [...this.boards.entries()].filter(([gid, b]) => this.player(gid)?.connected && !isFinished(b))
    if (active.length === 0) this.endRound()
  }

  private endRound() {
    for (const [gid, b] of this.boards) this.boards.set(gid, timeUp(b))
    this.phase = 'results'
    this.deadline = null
  }

  /** Called by the session's timer. */
  tick(now: number) {
    if (this.phase === 'playing' && this.deadline && now >= this.deadline) {
      this.endRound()
      this.onChange()
    }
  }

  private results(): RoundResult {
    const movies: RoundResult['movies'] = []
    if (this.mode === 'duel') {
      for (const [guesser, giver] of this.boardGiver) {
        const m = this.movies.get(giver)
        if (m) movies.push({ giverId: giver, forId: guesser, ...m })
      }
    } else if (this.giverId) {
      const m = this.movies.get(this.giverId)
      if (m) movies.push({ giverId: this.giverId, forId: null, ...m })
    }
    return { movies, deltas: { ...this.deltas }, solveOrder: [...this.solveOrder] }
  }

  viewFor(id: string): ClientView {
    const board = this.boards.get(id)
    const ended = this.phase === 'results'
    // Party guessers only see the answer once the round ends, so nobody spoils it early.
    const reveal = ended || (this.mode === 'duel' && !!board && isFinished(board))
    const isGiver = this.mode === 'party' && id === this.giverId
    const progress: ClientView['progress'] = {}
    for (const [gid, b] of this.boards) progress[gid] = progressOf(b)

    let giverMasks: ClientView['giverMasks'] = null
    if (isGiver && (this.phase === 'playing' || ended)) {
      giverMasks = {}
      for (const [gid, b] of this.boards) giverMasks[gid] = toView(b, false).cells
    }

    return {
      code: this.code,
      mode: this.mode,
      myId: id,
      adminId: this.adminId,
      players: this.players.map((p) => ({ ...p })),
      config: { ...this.config },
      phase: this.phase,
      round: this.round,
      giverId: this.giverId,
      nextGiverId: this.nextGiverId,
      submitted: [...this.movies.keys()],
      myBoard: board ? toView(board, reveal) : null,
      myMovie: this.movies.get(id) ?? null,
      progress,
      giverMasks,
      results: ended ? this.results() : null,
      timeLeftMs: this.deadline ? Math.max(0, this.deadline - Date.now()) : null,
    }
  }
}

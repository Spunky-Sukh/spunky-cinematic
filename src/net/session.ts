import { Peer, type DataConnection } from 'peerjs'
import { makeRoomCode, playerToken } from '../lib/code'
import { RoomHost } from './roomHost'
import { EMOJIS, type Action, type ClientMsg, type ClientView, type Reaction, type RoomConfig, type RoomMode, type ServerMsg } from './protocol'

/**
 * A live room connection. HostSession runs the room in this browser and
 * relays it to guests over WebRTC (PeerJS). GuestSession connects to a host.
 * Both expose the same snapshot + send() API to the UI.
 */

const PEER_PREFIX = 'cinematic-mg-'
const PING_MS = 2000
const STALE_MS = 9000
const CONNECT_TIMEOUT_MS = 15000

export type SessionStatus = 'connecting' | 'open' | 'error' | 'closed'

export interface SessionSnapshot {
  status: SessionStatus
  error: string | null
  notice: { id: number; text: string } | null
  view: ClientView | null
  /** Local timestamp when the round timer runs out. */
  deadlineAt: number | null
  reactions: (Reaction & { at: number })[]
}

export const EMPTY_SNAPSHOT: SessionSnapshot = { status: 'connecting', error: null, notice: null, view: null, deadlineAt: null, reactions: [] }

function peerErrorText(type: string): string {
  switch (type) {
    case 'peer-unavailable':
      return 'Room not found. Check the code, or ask the host to keep their tab open.'
    case 'browser-incompatible':
      return 'This browser does not support online play (WebRTC).'
    case 'network':
    case 'server-error':
    case 'socket-error':
    case 'socket-closed':
      return 'Could not reach the connection server. Check your internet and try again.'
    default:
      return `Connection problem (${type}).`
  }
}

export abstract class RoomSession {
  code: string
  readonly myId: string
  protected snap: SessionSnapshot = EMPTY_SNAPSHOT
  private listeners = new Set<() => void>()
  private noticeId = 0
  protected lastEmoji = 0

  constructor(code: string, myId: string) {
    this.code = code
    this.myId = myId
  }

  subscribe = (l: () => void) => {
    this.listeners.add(l)
    return () => {
      this.listeners.delete(l)
    }
  }

  getSnapshot = () => this.snap

  protected patch(p: Partial<SessionSnapshot>) {
    this.snap = { ...this.snap, ...p }
    this.listeners.forEach((l) => l())
  }

  protected setView(view: ClientView) {
    this.patch({ view, deadlineAt: view.timeLeftMs != null ? Date.now() + view.timeLeftMs : null })
  }

  protected notify(text: string) {
    this.patch({ notice: { id: ++this.noticeId, text } })
  }

  protected pushReaction(r: Reaction) {
    const now = Date.now()
    const reactions = [...this.snap.reactions.filter((x) => now - x.at < 4000), { ...r, at: now }].slice(-24)
    this.patch({ reactions })
  }

  /** Client-side emoji rate limit. */
  protected emojiAllowed() {
    const now = Date.now()
    if (now - this.lastEmoji < 900) return false
    this.lastEmoji = now
    return true
  }

  abstract send(a: Action): void
  abstract leave(): void
}

interface GuestConn {
  conn: DataConnection
  id: string | null
  lastSeen: number
}

export class HostSession extends RoomSession {
  private peer: Peer | null = null
  private host: RoomHost
  private conns = new Set<GuestConn>()
  private timer: ReturnType<typeof setInterval> | null = null
  private attempts = 0
  private lastEmojiBy = new Map<string, number>()
  private lastPing = 0
  private closed = false

  constructor(mode: RoomMode, config: RoomConfig, name: string) {
    // The host gets a fresh id: a host cannot rejoin after closing the tab anyway.
    super(makeRoomCode(), crypto.randomUUID())
    this.host = new RoomHost(this.code, mode, config, { id: this.myId, name })
    this.host.onChange = () => this.broadcast()
    this.open()
  }

  private open() {
    this.attempts++
    const peer = new Peer(PEER_PREFIX + this.code, { debug: 0 })
    this.peer = peer
    peer.on('open', () => {
      if (this.closed) return
      this.patch({ status: 'open', error: null })
      this.broadcast()
      this.timer ??= setInterval(() => this.heartbeat(), 500)
    })
    peer.on('connection', (conn) => this.accept(conn))
    peer.on('disconnected', () => {
      // Lost the signaling server; existing peers keep working, but reconnect so new ones can join.
      if (!this.closed && !peer.destroyed) setTimeout(() => !peer.destroyed && peer.reconnect(), 1500)
    })
    peer.on('error', (err) => {
      if (this.closed) return
      if (err.type === 'unavailable-id' && this.attempts < 4) {
        // Code clash with another room: pick a new code and try again.
        peer.destroy()
        this.code = makeRoomCode()
        this.host = new RoomHost(this.code, this.host.mode, this.host.config, {
          id: this.myId,
          name: this.host.players[0]?.name ?? 'Host',
        })
        this.host.onChange = () => this.broadcast()
        this.open()
        return
      }
      if (this.snap.status !== 'open') this.patch({ status: 'error', error: peerErrorText(err.type) })
    })
  }

  private accept(conn: DataConnection) {
    const g: GuestConn = { conn, id: null, lastSeen: Date.now() }
    this.conns.add(g)
    conn.on('data', (raw) => this.onMessage(g, raw as ClientMsg))
    const drop = () => {
      if (!this.conns.has(g)) return
      this.conns.delete(g)
      if (g.id && ![...this.conns].some((o) => o.id === g.id)) this.host.setConnected(g.id, false)
    }
    conn.on('close', drop)
    conn.on('error', drop)
  }

  private sendTo(g: GuestConn, msg: ServerMsg) {
    if (g.conn.open) {
      try {
        void g.conn.send(msg)
      } catch {
        /* connection is going away */
      }
    }
  }

  private onMessage(g: GuestConn, msg: ClientMsg) {
    g.lastSeen = Date.now()
    if (!msg || typeof msg !== 'object') return
    if (msg.t === 'ping') return
    if (msg.t === 'join') {
      const token = String(msg.token ?? '').slice(0, 64)
      const name = String(msg.name ?? '').trim().slice(0, 16) || 'Player'
      if (!token || token === this.myId) {
        this.sendTo(g, { t: 'error', message: 'You are already the host of this room in this tab.', fatal: true })
        return
      }
      // A refreshed tab replaces its old connection.
      for (const o of this.conns) if (o !== g && o.id === token) {
        this.conns.delete(o)
        o.conn.close()
      }
      const res = this.host.addPlayer(token, name)
      if (!res.ok) {
        this.sendTo(g, { t: 'error', message: res.message, fatal: true })
        setTimeout(() => g.conn.close(), 500)
        return
      }
      g.id = token
      this.sendTo(g, { t: 'state', view: this.host.viewFor(token) })
      return
    }
    if (msg.t === 'act' && g.id) this.applyAction(g.id, msg.a, g)
  }

  private applyAction(id: string, a: Action, g: GuestConn | null) {
    if (!a || typeof a !== 'object') return
    if (a.t === 'emoji') {
      if (!(EMOJIS as readonly string[]).includes(a.e)) return
      const now = Date.now()
      if (now - (this.lastEmojiBy.get(id) ?? 0) < 600) return
      this.lastEmojiBy.set(id, now)
      const r: Reaction = { id: `${id}-${now}`, from: id, e: a.e }
      for (const c of this.conns) if (c.id) this.sendTo(c, { t: 'emoji', r })
      this.pushReaction(r)
      return
    }
    const err = this.host.handle(id, a)
    if (err) {
      if (g) this.sendTo(g, { t: 'error', message: err, fatal: false })
      else this.notify(err)
    }
  }

  private heartbeat() {
    const now = Date.now()
    this.host.tick(now)
    for (const g of [...this.conns]) {
      if (now - g.lastSeen > STALE_MS) {
        this.conns.delete(g)
        g.conn.close()
        if (g.id && ![...this.conns].some((o) => o.id === g.id)) this.host.setConnected(g.id, false)
      }
    }
    if (now - this.lastPing >= PING_MS) {
      this.lastPing = now
      for (const g of this.conns) this.sendTo(g, { t: 'ping' })
    }
  }

  private broadcast() {
    for (const g of this.conns) if (g.id) this.sendTo(g, { t: 'state', view: this.host.viewFor(g.id) })
    this.setView(this.host.viewFor(this.myId))
  }

  send(a: Action) {
    if (a.t === 'emoji' && !this.emojiAllowed()) return
    this.applyAction(this.myId, a, null)
  }

  leave() {
    this.closed = true
    if (this.timer) clearInterval(this.timer)
    this.peer?.destroy()
    this.conns.clear()
  }
}

export class GuestSession extends RoomSession {
  private peer: Peer
  private conn: DataConnection | null = null
  private name: string
  private lastSeen = Date.now()
  private timer: ReturnType<typeof setInterval>
  private closed = false

  constructor(code: string, name: string) {
    super(code, playerToken())
    this.name = name
    this.peer = new Peer({ debug: 0 })
    this.peer.on('open', () => this.connect())
    this.peer.on('error', (err) => {
      if (this.closed) return
      if (this.snap.status === 'connecting') this.fail(peerErrorText(err.type))
    })
    this.timer = setInterval(() => this.heartbeat(), PING_MS)
    setTimeout(() => {
      if (!this.closed && this.snap.status === 'connecting') {
        this.fail('Could not connect to the room. Is the host still online?')
      }
    }, CONNECT_TIMEOUT_MS)
  }

  private connect() {
    const conn = this.peer.connect(PEER_PREFIX + this.code, { reliable: true, serialization: 'json' })
    this.conn = conn
    conn.on('open', () => {
      this.lastSeen = Date.now()
      void conn.send({ t: 'join', token: this.myId, name: this.name } satisfies ClientMsg)
    })
    conn.on('data', (raw) => this.onMessage(raw as ServerMsg))
    conn.on('close', () => this.hostGone())
    conn.on('error', () => this.hostGone())
  }

  private onMessage(msg: ServerMsg) {
    this.lastSeen = Date.now()
    if (!msg || typeof msg !== 'object') return
    switch (msg.t) {
      case 'state':
        if (this.snap.status !== 'open') this.patch({ status: 'open', error: null })
        this.setView(msg.view)
        break
      case 'emoji':
        this.pushReaction(msg.r)
        break
      case 'error':
        if (msg.fatal) this.fail(msg.message)
        else this.notify(msg.message)
        break
      case 'ping':
        break
    }
  }

  private heartbeat() {
    if (this.closed || !this.conn?.open) return
    void this.conn.send({ t: 'ping' } satisfies ClientMsg)
    if (this.snap.status === 'open' && Date.now() - this.lastSeen > STALE_MS) this.hostGone()
  }

  private fail(error: string) {
    if (this.closed) return
    this.patch({ status: 'error', error })
    this.shutdown()
  }

  private hostGone() {
    if (this.closed) return
    if (this.snap.status === 'open') {
      this.patch({ status: 'closed', error: 'The host left, so the room has closed.' })
      this.shutdown()
    } else if (this.snap.status === 'connecting') {
      this.fail('Could not join the room.')
    }
  }

  private shutdown() {
    this.closed = true
    clearInterval(this.timer)
    this.peer.destroy()
  }

  send(a: Action) {
    if (a.t === 'emoji' && !this.emojiAllowed()) return
    if (this.conn?.open) void this.conn.send({ t: 'act', a } satisfies ClientMsg)
  }

  leave() {
    this.shutdown()
  }
}

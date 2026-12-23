import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Toast } from '../components/Chrome'
import { EmojiBar } from '../components/EmojiBar'
import { PlayerList, type PlayerRowAction } from '../components/Players'
import { cleanCode, cleanName, CODE_LENGTH, loadName, saveName } from '../lib/code'
import { play } from '../lib/sound'
import { MAX_PLAYERS, type PublicPlayer } from '../net/protocol'
import { GuestSession, HostSession, type RoomSession } from '../net/session'
import { setSession, useSession, useSnapshot } from '../net/store'
import { Lobby, Picking, Playing, Results } from './room/Phases'
import { Timer } from './room/Timer'

function JoinForm({ code }: { code: string }) {
  const [name, setName] = useState(loadName)
  const clean = cleanName(name)
  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <motion.form
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass space-y-6 rounded-3xl p-6 text-center sm:p-8"
        onSubmit={(e) => {
          e.preventDefault()
          if (!clean) return
          saveName(clean)
          play('click')
          setSession(new GuestSession(code, clean))
        }}
      >
        <div className="text-5xl">🎟️</div>
        <div>
          <h2 className="font-display text-4xl tracking-wide">You're invited</h2>
          <p className="mt-1 text-sm text-muted">
            Joining room <span className="font-mono font-bold tracking-widest text-fg">{code}</span>
          </p>
        </div>
        <input className="input text-center text-lg" maxLength={16} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        <button className="btn btn-primary w-full text-lg" disabled={!clean}>
          Take my seat
        </button>
      </motion.form>
    </div>
  )
}

function StatusScreen({ icon, title, text, children }: { icon: string; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-16 text-center">
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass space-y-4 rounded-3xl p-8">
        <motion.div animate={{ rotate: icon === '🎞️' ? 360 : 0 }} transition={{ repeat: Infinity, duration: 2, ease: 'linear' }} className="inline-block text-6xl">
          {icon}
        </motion.div>
        <h2 className="font-display text-3xl tracking-wide">{title}</h2>
        {text && <p className="text-muted">{text}</p>}
        {children}
      </motion.div>
    </div>
  )
}

const phaseAnim = {
  initial: { opacity: 0, y: 20, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -20, filter: 'blur(6px)' },
}

function Room({ session }: { session: RoomSession }) {
  const snap = useSnapshot(session)
  const navigate = useNavigate()
  const isHost = session instanceof HostSession

  const leave = () => {
    setSession(null)
    navigate('/')
  }

  if (snap.status === 'connecting' || (snap.status === 'open' && !snap.view)) {
    return <StatusScreen icon="🎞️" title={isHost ? 'Opening your room…' : 'Joining room…'} text="Connecting projectors and popping popcorn." />
  }
  if (snap.status === 'error' || snap.status === 'closed' || !snap.view) {
    return (
      <StatusScreen icon={snap.status === 'closed' ? '🚪' : '📡'} title={snap.status === 'closed' ? 'Room closed' : 'Could not connect'} text={snap.error ?? undefined}>
        <div className="flex gap-2">
          {!isHost && snap.status === 'error' && (
            <button className="btn btn-primary flex-1" onClick={() => setSession(new GuestSession(session.code, loadName() || 'Player'))}>
              Try again
            </button>
          )}
          <button className="btn btn-ghost flex-1" onClick={leave}>
            Home
          </button>
        </div>
      </StatusScreen>
    )
  }

  const view = snap.view
  const send = session.send.bind(session)
  const canManage = view.mode === 'party' && (view.myId === view.adminId || view.myId === view.giverId)

  const actions = (p: PublicPlayer): PlayerRowAction[] => {
    if (!canManage || !p.connected || view.phase === 'lobby') return []
    if (p.id === view.giverId && view.phase !== 'playing') return []
    if (p.id === view.nextGiverId) return []
    if (view.phase === 'playing' && p.id === view.giverId && !view.nextGiverId) return []
    const transfer = () => {
      play('pop')
      send({ t: 'transfer', to: p.id })
    }
    if (p.handRaised) return [{ label: '✋ Accept', onClick: transfer, primary: true }]
    if (p.id === view.myId && view.myId === view.giverId) return []
    const label = view.phase === 'playing' ? (p.id === view.giverId ? '↩ Keep as giver' : '⏭ Next giver') : '🎬 Make giver'
    return [{ label, onClick: transfer }]
  }

  const phaseEl = {
    lobby: <Lobby view={view} send={send} />,
    picking: <Picking view={view} send={send} />,
    playing: <Playing view={view} send={send} />,
    results: <Results view={view} send={send} />,
  }[view.phase]

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip text-sm">{view.mode === 'duel' ? '⚔️ Duel' : '🍿 Party'}</span>
          <span className="chip font-mono text-sm tracking-widest">#{view.code}</span>
          {view.round > 0 && <span className="chip text-sm">Round {view.round}</span>}
          {isHost && <span className="chip bg-gold/15 text-sm text-gold">You're hosting: keep this tab open</span>}
        </div>
        {view.phase === 'playing' && snap.deadlineAt && <Timer deadlineAt={snap.deadlineAt} totalSec={view.config.timerSec} />}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <AnimatePresence mode="wait">
          <motion.main key={`${view.phase}-${view.round}`} {...phaseAnim} transition={{ duration: 0.3 }} className="min-w-0">
            {phaseEl}
          </motion.main>
        </AnimatePresence>
        <aside className="space-y-4">
          <PlayerList
            players={view.players}
            myId={view.myId}
            adminId={view.adminId}
            giverId={view.giverId}
            nextGiverId={view.nextGiverId}
            progress={view.phase === 'playing' || view.phase === 'results' ? view.progress : undefined}
            actions={actions}
            title={view.phase === 'lobby' ? 'In the lobby' : 'Leaderboard'}
            max={MAX_PLAYERS[view.mode]}
          />
          {canManage && view.players.some((p) => p.handRaised) && (
            <p className="px-2 text-xs text-muted">✋ Someone wants to give the next movie. Accept them in the list above.</p>
          )}
          <button className="btn btn-ghost w-full text-sm" onClick={leave}>
            {isHost ? '✖ Close room' : '← Leave room'}
          </button>
        </aside>
      </div>

      <Toast notice={snap.notice} />
      <EmojiBar reactions={snap.reactions} players={view.players} onSend={(e) => send({ t: 'emoji', e })} />
    </div>
  )
}

export function RoomPage() {
  const params = useParams()
  const code = cleanCode(params.code ?? '')
  const session = useSession()
  const navigate = useNavigate()
  const snap = useSnapshot(session)

  // A host whose code clashed got a new one: follow it.
  useEffect(() => {
    if (session instanceof HostSession && session.code !== code) navigate(`/room/${session.code}`, { replace: true })
  }, [session, code, navigate, snap])

  if (code.length !== CODE_LENGTH) {
    return (
      <StatusScreen icon="❓" title="Invalid room code">
        <Link to="/" className="btn btn-primary w-full">
          Home
        </Link>
      </StatusScreen>
    )
  }
  if (!session || (session.code !== code && !(session instanceof HostSession))) return <JoinForm code={code} />
  return <Room session={session} />
}

import { motion } from 'motion/react'
import { useState } from 'react'
import { GameBoard } from '../../components/GameBoard'
import { MovieInput } from '../../components/MovieInput'
import { Avatar, ProgressBar, StatusLabel } from '../../components/Players'
import { WordMask } from '../../components/WordMask'
import { createBoard, toView } from '../../game/engine'
import { FIRST_BONUS, GIVER_PER_SOLVER, SOLVE_POINTS } from '../../game/scoring'
import { roomLink } from '../../lib/code'
import { play } from '../../lib/sound'
import { MAX_PLAYERS, type Action, type ClientView } from '../../net/protocol'
import { ConfigPicker } from './ConfigPicker'

export interface PhaseProps {
  view: ClientView
  send: (a: Action) => void
}

const nameOf = (v: ClientView, id: string | null | undefined) => v.players.find((p) => p.id === id)?.name ?? 'Someone'

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={`glass rounded-3xl p-6 sm:p-8 ${className}`}>
      {children}
    </motion.div>
  )
}

function Waiting({ icon, title, text }: { icon: string; title: string; text?: string }) {
  return (
    <Card className="text-center">
      <motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 1.8 }} className="text-6xl">
        {icon}
      </motion.div>
      <h2 className="mt-4 font-display text-3xl tracking-wide sm:text-4xl">{title}</h2>
      {text && <p className="mt-2 text-muted">{text}</p>}
      <div className="mt-5 flex justify-center gap-1.5">
        {[0, 1, 2].map((i) => (
          <motion.span key={i} className="h-2 w-2 rounded-full bg-accent" animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.2 }} />
        ))}
      </div>
    </Card>
  )
}

export function RaiseHand({ view, send }: PhaseProps) {
  const me = view.players.find((p) => p.id === view.myId)
  if (view.mode !== 'party' || !me || view.giverId === view.myId || view.nextGiverId === view.myId) return null
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      className={`btn w-full ${me.handRaised ? 'btn-primary' : 'btn-ghost'}`}
      onClick={() => {
        play('pop')
        send({ t: 'raiseHand', up: !me.handRaised })
      }}
    >
      <motion.span animate={me.handRaised ? { rotate: [0, 20, -10, 20, 0] } : {}} transition={{ repeat: Infinity, duration: 1.2 }}>
        ✋
      </motion.span>
      {me.handRaised ? 'Hand raised. Tap to lower' : 'Raise hand to give the next movie'}
    </motion.button>
  )
}

export function Lobby({ view, send }: PhaseProps) {
  const [copied, setCopied] = useState<'link' | 'code' | null>(null)
  const isAdmin = view.myId === view.adminId
  const online = view.players.filter((p) => p.connected).length
  const link = roomLink(view.code)
  const canStart = view.mode === 'duel' ? online === 2 : online >= 2

  const copy = async (what: 'link' | 'code') => {
    try {
      await navigator.clipboard.writeText(what === 'link' ? link : view.code)
      setCopied(what)
      play('click')
      setTimeout(() => setCopied(null), 1600)
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <div className="space-y-5">
      <Card className="text-center">
        <p className="text-xs font-bold tracking-widest text-muted uppercase">Room code</p>
        <div className="mt-2 flex justify-center gap-1.5 sm:gap-2">
          {[...view.code].map((c, i) => (
            <motion.span
              key={i}
              initial={{ rotateY: 90, opacity: 0 }}
              animate={{ rotateY: 0, opacity: 1 }}
              transition={{ delay: i * 0.06 }}
              className="glass grid h-14 w-11 place-items-center rounded-xl font-mono text-3xl font-black sm:h-16 sm:w-13 sm:text-4xl"
            >
              {c}
            </motion.span>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button className="btn btn-primary" onClick={() => copy('link')}>
            {copied === 'link' ? '✓ Link copied' : '🔗 Copy invite link'}
          </button>
          <button className="btn btn-ghost" onClick={() => copy('code')}>
            {copied === 'code' ? '✓ Copied' : '📋 Copy code'}
          </button>
          {'share' in navigator && (
            <button
              className="btn btn-ghost"
              onClick={() => navigator.share({ title: 'Cinematic – Movie Guesser', text: `Join my Cinematic room: ${view.code}`, url: link }).catch(() => {})}
            >
              📤 Share
            </button>
          )}
        </div>
        <p className="mt-4 text-sm text-muted">
          {view.mode === 'duel'
            ? online < 2
              ? 'Send the link to your opponent. The duel starts once they join.'
              : 'Your opponent is here! 🎉'
            : `${online}/${MAX_PLAYERS.party} players in the room.`}
        </p>
      </Card>

      {view.mode === 'party' && (
        <Card>
          <ConfigPicker config={view.config} disabled={!isAdmin} onChange={(config) => send({ t: 'config', config })} />
          {!isAdmin && <p className="mt-3 text-xs text-muted">Only the admin can change these settings.</p>}
        </Card>
      )}

      <Card className="text-center">
        <h3 className="font-display text-2xl tracking-wide">How scoring works</h3>
        <p className="mt-2 text-sm text-muted">
          +{SOLVE_POINTS} for guessing the movie · +{FIRST_BONUS} bonus for the first solver
          {view.mode === 'party' && GIVER_PER_SOLVER > 0 && ` · giver earns +${GIVER_PER_SOLVER} per solver`}
        </p>
        {isAdmin ? (
          <button className="btn btn-primary mt-5 w-full text-lg" disabled={!canStart} onClick={() => send({ t: 'start' })}>
            {canStart ? '🎬 Start the show' : view.mode === 'duel' ? 'Waiting for opponent…' : 'Need at least 2 players'}
          </button>
        ) : (
          <p className="mt-5 font-semibold">Waiting for {nameOf(view, view.adminId)} to start…</p>
        )}
      </Card>
    </div>
  )
}

export function Picking({ view, send }: PhaseProps) {
  if (view.mode === 'duel') {
    const opp = view.players.find((p) => p.id !== view.myId)
    const mine = view.submitted.includes(view.myId)
    const theirs = !!opp && view.submitted.includes(opp.id)
    if (!mine) {
      return (
        <MovieInput
          title={`A movie for ${opp?.name ?? 'your rival'}`}
          subtitle={`Round ${view.round} · ${theirs ? `${opp?.name} is ready and waiting!` : `${opp?.name ?? 'They'} is picking one for you too.`}`}
          onSubmit={(movie, hint) => send({ t: 'setMovie', movie, hint })}
        />
      )
    }
    return (
      <Waiting
        icon="🎞️"
        title={theirs ? 'Rolling…' : `Waiting for ${opp?.name ?? 'opponent'}`}
        text={view.myMovie ? `You gave “${view.myMovie.movie}”. Both boards start together.` : undefined}
      />
    )
  }

  const giver = nameOf(view, view.giverId)
  if (view.giverId === view.myId) {
    return (
      <MovieInput
        title="You're the director 🎬"
        subtitle={`Round ${view.round} · everyone else guesses your movie`}
        submitLabel="Start round"
        onSubmit={(movie, hint) => send({ t: 'setMovie', movie, hint })}
      />
    )
  }
  return (
    <div className="space-y-4">
      <Waiting icon="🎬" title={`${giver} is picking a movie`} text="Get your guessing hat on." />
      <RaiseHand view={view} send={send} />
    </div>
  )
}

export function Playing({ view, send }: PhaseProps) {
  if (view.myBoard) {
    const giverName =
      view.mode === 'duel' ? nameOf(view, view.players.find((p) => p.id !== view.myId)?.id) : nameOf(view, view.giverId)
    return (
      <div className="space-y-6">
        <Card className="px-3 sm:px-8">
          <GameBoard
            view={view.myBoard}
            caption={`${giverName}'s movie`}
            onLetter={(l) => send({ t: 'letter', l })}
            onFull={(text) => send({ t: 'full', text })}
            onSurrender={() => send({ t: 'surrender' })}
          />
        </Card>
        {view.myBoard.status !== 'playing' && <Waiting icon="🍿" title="Waiting for the others" text="The round ends when everyone is done." />}
        <RaiseHand view={view} send={send} />
      </div>
    )
  }

  if (view.mode === 'party' && view.giverId === view.myId) {
    const guessers = view.players.filter((p) => view.progress[p.id])
    return (
      <div className="space-y-5">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-widest text-muted uppercase">Your movie</p>
              <p className="font-display text-gradient text-3xl tracking-wide sm:text-4xl">{view.myMovie?.movie}</p>
              {view.myMovie?.hint && <p className="text-sm text-muted">💡 {view.myMovie.hint}</p>}
            </div>
            <button className="btn btn-ghost" onClick={() => send({ t: 'endRound' })}>
              ⏹ End round now
            </button>
          </div>
        </Card>
        <div className="grid gap-4 sm:grid-cols-2">
          {guessers.map((p) => {
            const prog = view.progress[p.id]
            const cells = view.giverMasks?.[p.id] ?? []
            return (
              <motion.div key={p.id} layout className="glass space-y-3 rounded-2xl p-4">
                <div className="flex items-center gap-2">
                  <Avatar p={p} size={28} />
                  <span className="flex-1 truncate font-semibold">{p.name}</span>
                  <span className="text-xs"><StatusLabel p={prog} /></span>
                </div>
                <WordMask cells={cells} size="sm" />
                <ProgressBar p={prog} />
              </motion.div>
            )
          })}
        </div>
      </div>
    )
  }

  return <Waiting icon="🎟️" title="Round in progress" text="You joined mid-round. You'll be guessing next round!" />
}

export function Results({ view, send }: PhaseProps) {
  const r = view.results
  const canNext = view.mode === 'duel' || view.myId === view.giverId || view.myId === view.adminId
  const nextGiver = view.nextGiverId ?? view.giverId
  const ranked = [...view.players].sort((a, b) => (r?.deltas[b.id] ?? 0) - (r?.deltas[a.id] ?? 0))

  return (
    <div className="space-y-5">
      <Card className="text-center">
        <p className="text-xs font-bold tracking-widest text-muted uppercase">Round {view.round} · that's a wrap</p>
        <div className="mt-4 space-y-6">
          {r?.movies.map((m) => (
            <motion.div key={m.giverId} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="space-y-2">
              <p className="text-sm text-muted">
                {nameOf(view, m.giverId)}'s movie{m.forId ? ` for ${nameOf(view, m.forId)}` : ''}
                {m.hint && ` · 💡 ${m.hint}`}
              </p>
              <WordMask cells={toView({ ...createBoard(m.movie), status: 'won' }).cells} size="sm" />
            </motion.div>
          ))}
        </div>
      </Card>

      <Card>
        <h3 className="mb-3 font-display text-2xl tracking-wide">Points this round</h3>
        <ul className="space-y-2">
          {ranked.map((p) => {
            const d = r?.deltas[p.id] ?? 0
            const first = r?.solveOrder[0] === p.id
            const prog = view.progress[p.id]
            return (
              <li key={p.id} className="flex items-center gap-3 rounded-xl bg-fg/[0.04] px-3 py-2">
                <Avatar p={p} size={30} />
                <span className="flex-1 truncate font-semibold">
                  {p.name} {first && <span className="chip ml-1 bg-gold/20 text-gold">⚡ First!</span>}
                </span>
                <span className="text-xs">{prog ? <StatusLabel p={prog} /> : <span className="text-muted">🎬 giver</span>}</span>
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className={`w-12 text-right font-display text-2xl ${d > 0 ? 'text-good' : 'text-muted'}`}>
                  +{d}
                </motion.span>
              </li>
            )
          })}
        </ul>
      </Card>

      {view.mode === 'party' && (
        <p className="text-center text-sm text-muted">
          Next movie by <b className="text-fg">{nameOf(view, nextGiver)}</b>
          {view.myId === view.giverId || view.myId === view.adminId ? ': pick someone else from the player list to hand it over.' : '.'}
        </p>
      )}
      {canNext ? (
        <button className="btn btn-primary w-full text-lg" onClick={() => send({ t: 'next' })}>
          🎬 Next round
        </button>
      ) : (
        <p className="text-center font-semibold">Waiting for {nameOf(view, view.giverId)} to start the next round…</p>
      )}
      <RaiseHand view={view} send={send} />
    </div>
  )
}

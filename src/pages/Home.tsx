import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { LogoMark } from '../components/Logo'
import { cleanCode, CODE_LENGTH } from '../lib/code'
import { play } from '../lib/sound'

const MODES = [
  {
    to: '/local',
    icon: '🛋️',
    title: 'Couch Duo',
    tag: '2 players · same screen',
    text: 'One player secretly types a movie, the other guesses. Swap and keep score.',
  },
  {
    to: '/create/duel',
    icon: '⚔️',
    title: 'Online Duel',
    tag: '2 players · room link',
    text: 'Swap movies with a friend and race in parallel. First to crack it grabs the bonus.',
  },
  {
    to: '/create/party',
    icon: '🍿',
    title: 'Party Room',
    tag: '3–8 players · room link',
    text: 'One player gives the movie, everyone guesses. Pass the mic or raise your hand.',
  },
]

const RULES = [
  ['🔤', '9 chances', 'Each wrong letter slashes one letter of C·I·N·E·M·A·T·I·C.'],
  ['🎟️', '3 golden tickets', 'Guess the full title any time. A miss burns a ticket.'],
  ['🏆', 'Points', '+10 for solving, +5 bonus for whoever solves first.'],
]

export function Home() {
  const [code, setCode] = useState('')
  const navigate = useNavigate()
  const word = 'CINEMATIC'

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-center px-4 pt-10 pb-24 sm:pt-16">
      <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
        <LogoMark size={110} animate />
      </motion.div>
      <h1 className="mt-6 flex font-display text-6xl font-extrabold tracking-[0.12em] sm:text-8xl md:text-9xl" aria-label={word}>
        {[...word].map((ch, i) => (
          <motion.span
            key={i}
            className="text-gradient inline-block"
            initial={{ opacity: 0, y: 60, rotateX: -90 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ delay: 0.3 + i * 0.07, type: 'spring', stiffness: 200, damping: 14 }}
            whileHover={{ y: -10, scale: 1.1 }}
          >
            {ch}
          </motion.span>
        ))}
      </h1>
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1 }}
        className="mt-3 max-w-xl text-center text-base text-muted sm:text-lg"
      >
        The movie guessing game. Crack the title before the reel runs out.
      </motion.p>

      <div className="mt-12 grid w-full gap-4 md:grid-cols-3">
        {MODES.map((m, i) => (
          <motion.div
            key={m.to}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.1 + i * 0.12, type: 'spring', stiffness: 120, damping: 16 }}
          >
            <Link to={m.to} onClick={() => play('click')} className="group block h-full">
              <motion.div
                whileHover={{ y: -8, rotateX: 4, rotateY: -4 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className="glass relative h-full overflow-hidden rounded-3xl p-6 [transform-style:preserve-3d]"
              >
                <div className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-accent/25 blur-3xl transition-opacity duration-500 group-hover:opacity-100 md:opacity-0" />
                <div className="text-5xl">{m.icon}</div>
                <h2 className="mt-4 font-display text-3xl tracking-wide">{m.title}</h2>
                <p className="mt-1 text-xs font-bold tracking-widest text-accent uppercase">{m.tag}</p>
                <p className="mt-3 text-sm text-muted">{m.text}</p>
                <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-fg transition-transform group-hover:translate-x-1">
                  Play now →
                </span>
              </motion.div>
            </Link>
          </motion.div>
        ))}
      </div>

      <motion.form
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        className="glass mt-6 flex w-full max-w-xl flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center"
        onSubmit={(e) => {
          e.preventDefault()
          if (code.length === CODE_LENGTH) navigate(`/room/${code}`)
        }}
      >
        <span className="px-2 text-sm font-semibold whitespace-nowrap">Got a room code?</span>
        <input
          className="input text-center font-mono text-lg tracking-[0.4em] uppercase"
          placeholder="ABC123"
          value={code}
          onChange={(e) => setCode(cleanCode(e.target.value))}
          aria-label="Room code"
        />
        <button className="btn btn-primary" disabled={code.length !== CODE_LENGTH}>
          Join
        </button>
      </motion.form>

      <div className="mt-14 grid w-full gap-4 sm:grid-cols-3">
        {RULES.map(([icon, title, text], i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            className="flex gap-3 rounded-2xl p-4"
          >
            <span className="text-3xl">{icon}</span>
            <div>
              <p className="font-semibold">{title}</p>
              <p className="text-sm text-muted">{text}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

import { motion } from 'motion/react'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { cleanName, loadName, saveName } from '../lib/code'
import { play } from '../lib/sound'
import { DEFAULT_CONFIG, type RoomConfig, type RoomMode } from '../net/protocol'
import { HostSession } from '../net/session'
import { setSession } from '../net/store'
import { ConfigPicker } from './room/ConfigPicker'

export function CreateRoom() {
  const { mode } = useParams()
  const navigate = useNavigate()
  const [name, setName] = useState(loadName)
  const [config, setConfig] = useState<RoomConfig>(DEFAULT_CONFIG)
  if (mode !== 'duel' && mode !== 'party') return <Navigate to="/" replace />
  const m: RoomMode = mode
  const clean = cleanName(name)

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <motion.form
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass space-y-6 rounded-3xl p-6 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault()
          if (!clean) return
          saveName(clean)
          play('click')
          const s = new HostSession(m, config, clean)
          setSession(s)
          navigate(`/room/${s.code}`)
        }}
      >
        <div className="text-center">
          <div className="text-5xl">{m === 'duel' ? '⚔️' : '🍿'}</div>
          <h2 className="mt-2 font-display text-4xl tracking-wide">{m === 'duel' ? 'Online Duel' : 'Party Room'}</h2>
          <p className="text-sm text-muted">
            {m === 'duel'
              ? 'Create a room, share the link, and swap movies with a friend.'
              : 'Up to 8 players. You start as admin and first movie giver.'}
          </p>
        </div>
        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">Your name</span>
          <input className="input" maxLength={16} placeholder="Director" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </label>
        {m === 'party' && <ConfigPicker config={config} onChange={setConfig} />}
        <button className="btn btn-primary w-full text-lg" disabled={!clean}>
          Create room ✨
        </button>
        <p className="text-center text-xs text-muted">Keep this tab open: your browser hosts the room.</p>
      </motion.form>
    </div>
  )
}

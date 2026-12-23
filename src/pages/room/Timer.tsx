import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { play } from '../../lib/sound'

export function Timer({ deadlineAt, totalSec }: { deadlineAt: number; totalSec: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, Math.ceil((deadlineAt - now) / 1000))
  useEffect(() => {
    if (left > 0 && left <= 10) play('tick')
  }, [left])
  const pct = Math.min(100, (left / totalSec) * 100)
  const urgent = left <= 15
  return (
    <div className="glass flex items-center gap-3 rounded-2xl px-4 py-2">
      <motion.span animate={urgent ? { scale: [1, 1.15, 1] } : {}} transition={{ repeat: Infinity, duration: 1 }} className="text-lg">
        ⏱️
      </motion.span>
      <div className="w-28 sm:w-40">
        <div className="h-1.5 overflow-hidden rounded-full bg-fg/10">
          <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${pct}%`, background: urgent ? 'var(--bad)' : 'var(--accent)' }} />
        </div>
      </div>
      <span className={`font-mono text-lg font-bold tabular-nums ${urgent ? 'text-bad' : ''}`}>
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
      </span>
    </div>
  )
}

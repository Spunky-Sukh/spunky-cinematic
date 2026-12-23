import { AnimatePresence, motion } from 'motion/react'
import type { CSSProperties } from 'react'
import { useTheme, type Effect } from '../themes/themes'

// Deterministic pseudo-random particle layouts (generated once, outside render).
function seeded(n: number, seed: number) {
  let s = seed
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
  return Array.from({ length: n }, () => ({ a: rnd(), b: rnd(), c: rnd(), d: rnd() }))
}
const P40 = seeded(40, 7)
const P70 = seeded(70, 13)
const P60 = seeded(60, 29)

const layer = 'pointer-events-none absolute inset-0 overflow-hidden'

function Blobs({ colors }: { colors: string[] }) {
  return (
    <>
      {colors.map((c, i) => (
        <div
          key={i}
          className="absolute rounded-full blur-3xl"
          style={{
            width: '55vmax',
            height: '55vmax',
            left: `${[-15, 55, 20][i % 3]}%`,
            top: `${[-20, 10, 55][i % 3]}%`,
            background: `radial-gradient(circle, color-mix(in oklab, ${c} 45%, transparent), transparent 65%)`,
            animation: `blob ${22 + i * 6}s ease-in-out ${i * -5}s infinite`,
          }}
        />
      ))}
    </>
  )
}

function Spotlight() {
  return (
    <div className={layer}>
      <Blobs colors={['var(--accent)', 'var(--accent-2)']} />
      <div
        className="absolute -top-1/3 left-1/4 h-[140vh] w-[40vw] origin-top opacity-25 blur-2xl"
        style={{
          background: 'linear-gradient(to bottom, color-mix(in oklab, var(--gold) 70%, transparent), transparent 80%)',
          clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)',
          animation: 'spot-a 14s ease-in-out infinite',
        }}
      />
      <div className="grain" />
    </div>
  )
}

function Neon() {
  return (
    <div className={layer}>
      <Blobs colors={['var(--accent)', 'var(--accent-2)', 'var(--accent)']} />
      <div className="absolute inset-x-0 bottom-0 h-[45vh] [perspective:400px]">
        <div
          className="absolute inset-x-[-50%] bottom-0 h-[200%] origin-bottom opacity-40"
          style={{
            transform: 'rotateX(70deg)',
            backgroundImage:
              'linear-gradient(var(--accent-2) 1px, transparent 1px), linear-gradient(90deg, var(--accent) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
            animation: 'grid 1.6s linear infinite',
            maskImage: 'linear-gradient(to top, black, transparent)',
          }}
        />
      </div>
    </div>
  )
}

function Light() {
  return (
    <div className={layer}>
      <Blobs colors={['var(--accent)', 'var(--accent-2)', 'var(--gold)']} />
    </div>
  )
}

function Sparks() {
  return (
    <div className={layer}>
      <div
        className="absolute inset-0 opacity-60"
        style={{ background: 'radial-gradient(ellipse at 50% 120%, color-mix(in oklab, var(--accent) 35%, transparent), transparent 60%)' }}
      />
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'repeating-linear-gradient(115deg, var(--accent-2) 0 1px, transparent 1px 14px)',
        }}
      />
      {P40.map((p, i) => (
        <span
          key={i}
          className="absolute bottom-[-10px] rounded-full"
          style={{
            left: `${p.a * 100}%`,
            width: 2 + p.b * 4,
            height: 2 + p.b * 4,
            background: 'var(--accent)',
            boxShadow: '0 0 12px 2px var(--accent)',
            animation: `rise ${6 + p.c * 9}s linear ${-p.d * 15}s infinite`,
          }}
        />
      ))}
    </div>
  )
}

function Sand() {
  return (
    <div className={layer}>
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(circle at 78% 18%, color-mix(in oklab, var(--gold) 45%, transparent), transparent 35%)' }}
      />
      {P70.map((p, i) => (
        <span
          key={i}
          className="absolute rounded-full"
          style={{
            top: `${20 + p.a * 80}%`,
            width: 1 + p.b * 3,
            height: 1 + p.b * 3,
            background: 'color-mix(in oklab, var(--gold) 80%, white)',
            opacity: 0.6,
            animation: `drift ${9 + p.c * 14}s linear ${-p.d * 22}s infinite`,
          }}
        />
      ))}
      <svg className="absolute bottom-0 w-full opacity-80" viewBox="0 0 1440 260" preserveAspectRatio="none" style={{ height: '32vh' }}>
        <path d="M0 160 C 240 90 420 210 720 150 C 1000 95 1200 190 1440 130 L1440 260 L0 260 Z" fill="color-mix(in oklab, var(--accent) 30%, var(--bg))" />
        <path d="M0 210 C 300 150 520 250 860 200 C 1120 165 1300 230 1440 200 L1440 260 L0 260 Z" fill="color-mix(in oklab, var(--accent) 18%, var(--bg))" />
      </svg>
    </div>
  )
}

function Rain() {
  return (
    <div className={layer}>
      <div
        className="absolute -top-[10vh] left-1/2 h-[90vh] w-[70vmax] origin-top -translate-x-1/2 opacity-25 blur-xl"
        style={{
          background: 'linear-gradient(to bottom, var(--accent), transparent 85%)',
          clipPath: 'polygon(47% 0, 53% 0, 100% 100%, 0 100%)',
          animation: 'sweep 12s ease-in-out infinite',
        }}
      />
      <div
        className="absolute top-[8vh] left-1/2 h-24 w-24 -translate-x-1/2 rounded-full opacity-40 blur-2xl"
        style={{ background: 'var(--accent)' }}
      />
      {P60.map((p, i) => (
        <span
          key={i}
          className="absolute top-0 w-px"
          style={{
            left: `${p.a * 120}%`,
            height: 40 + p.b * 60,
            background: 'linear-gradient(to bottom, transparent, color-mix(in oklab, var(--text) 45%, transparent))',
            animation: `rain ${0.7 + p.c * 0.6}s linear ${-p.d * 2}s infinite`,
          }}
        />
      ))}
      <svg className="absolute bottom-0 w-full opacity-70" viewBox="0 0 1440 200" preserveAspectRatio="none" style={{ height: '24vh' }}>
        <path
          d="M0 200 V120 h60 V80 h40 V130 h50 V60 h30 V40 h20 V60 h30 V140 h70 V90 h50 V120 h40 V50 h25 V20 h10 V50 h25 V130 h80 V100 h60 V140 h50 V70 h40 V110 h60 V60 h30 V30 h15 V60 h30 V130 h70 V90 h50 V140 h60 V80 h40 V120 h60 V200 Z"
          fill="color-mix(in oklab, var(--bg-2) 80%, black)"
        />
      </svg>
    </div>
  )
}

function Waves() {
  const wave = (fill: string, dur: number, h: string, op: number) => (
    <div className="absolute bottom-0 h-[var(--h)] w-[200%]" style={{ '--h': h, opacity: op, animation: `wave ${dur}s linear infinite` } as CSSProperties}>
      <svg className="h-full w-full" viewBox="0 0 2880 200" preserveAspectRatio="none">
        <path
          d="M0 100 Q 180 40 360 100 T 720 100 T 1080 100 T 1440 100 T 1800 100 T 2160 100 T 2520 100 T 2880 100 V200 H0 Z"
          fill={fill}
        />
      </svg>
    </div>
  )
  return (
    <div className={layer}>
      {P40.map((p, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            left: `${p.a * 100}%`,
            top: `${p.b * 55}%`,
            width: 1 + p.c * 2,
            height: 1 + p.c * 2,
            animation: `twinkle ${2 + p.d * 4}s ease-in-out ${-p.a * 4}s infinite`,
          }}
        />
      ))}
      <div
        className="absolute top-[10%] right-[12%] h-28 w-28 rounded-full opacity-70 blur-[2px]"
        style={{ background: 'radial-gradient(circle at 35% 35%, #fff8e1, var(--gold) 60%, transparent 72%)' }}
      />
      {wave('color-mix(in oklab, var(--accent-2) 30%, var(--bg))', 18, '30vh', 0.6)}
      {wave('color-mix(in oklab, var(--accent-2) 20%, var(--bg))', 12, '22vh', 0.8)}
      {wave('color-mix(in oklab, var(--accent) 14%, var(--bg))', 8, '14vh', 0.9)}
    </div>
  )
}

const EFFECTS: Record<Effect, () => React.JSX.Element> = {
  spotlight: Spotlight,
  neon: Neon,
  light: Light,
  sparks: Sparks,
  sand: Sand,
  rain: Rain,
  waves: Waves,
}

export function Background() {
  const theme = useTheme()
  const Fx = EFFECTS[theme.effect]
  return (
    <div className="fixed inset-0 -z-10 bg-bg" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at top, var(--bg-2), var(--bg) 70%)' }}
      />
      <AnimatePresence mode="sync">
        <motion.div
          key={theme.id}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
        >
          <Fx />
        </motion.div>
      </AnimatePresence>
      {/* letterbox vignette */}
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at center, transparent 55%, color-mix(in oklab, var(--bg) 80%, black) 100%)' }}
      />
    </div>
  )
}

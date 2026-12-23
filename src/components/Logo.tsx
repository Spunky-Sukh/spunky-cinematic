import { motion } from 'motion/react'
import { useId } from 'react'

const HOLE_ANGLES = [60, 90, 120, 150, 180, 210, 240, 270, 300] // 9 perforations, one per CINEMATIC letter

/** Film-strip "C" with a play button: the Cinematic mark. Colours follow the active theme. */
export function LogoMark({ size = 40, animate = false }: { size?: number; animate?: boolean }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent-2)" />
        </linearGradient>
        <mask id={`m${id}`}>
          <rect width="100" height="100" fill="#fff" />
          {HOLE_ANGLES.map((a) => (
            <rect
              key={a}
              x="-2.6"
              y="-2.6"
              width="5.2"
              height="5.2"
              rx="1.2"
              fill="#000"
              transform={`rotate(${a} 50 50) translate(84 50)`}
            />
          ))}
        </mask>
      </defs>
      <motion.g
        mask={`url(#m${id})`}
        initial={animate ? { rotate: -200, opacity: 0 } : false}
        animate={{ rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 60, damping: 14 }}
        style={{ originX: '50px', originY: '50px' }}
      >
        <motion.path
          d="M 76.05 28.14 A 34 34 0 1 0 76.05 71.86"
          fill="none"
          stroke={`url(#g${id})`}
          strokeWidth="18"
          initial={animate ? { pathLength: 0 } : false}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: 'easeInOut' }}
        />
      </motion.g>
      <motion.path
        d="M 44 38 L 64 50 L 44 62 Z"
        fill="var(--gold)"
        stroke="var(--gold)"
        strokeWidth="4"
        strokeLinejoin="round"
        initial={animate ? { scale: 0, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: animate ? 0.8 : 0, type: 'spring', stiffness: 300, damping: 12 }}
        style={{ originX: '52px', originY: '50px' }}
      />
    </svg>
  )
}

export function Logo({ size = 36, big = false }: { size?: number; big?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} animate={big} />
      <motion.span
        initial={big ? { opacity: 0, x: -16, letterSpacing: '0.6em' } : false}
        animate={{ opacity: 1, x: 0, letterSpacing: '0.12em' }}
        transition={{ delay: big ? 0.5 : 0, duration: 0.8, ease: 'easeOut' }}
        className="font-display text-gradient leading-none font-extrabold"
        style={{ fontSize: size * 0.62 }}
      >
        CINEMATIC
      </motion.span>
    </span>
  )
}

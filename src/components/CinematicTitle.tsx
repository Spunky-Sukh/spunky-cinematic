import { AnimatePresence, motion } from 'motion/react'
import { TITLE } from '../game/engine'

/** The 9 CINEMATIC letters – each wrong guess slashes one and stamps the wrong letter over it. */
export function CinematicTitle({ wrong, size = 'lg' }: { wrong: string[]; size?: 'lg' | 'sm' }) {
  const big = size === 'lg'
  return (
    <motion.div
      key={wrong.length}
      animate={wrong.length ? { x: [0, -10, 9, -6, 4, 0] } : {}}
      transition={{ duration: 0.45 }}
      className={`flex justify-center ${big ? 'gap-1 sm:gap-2' : 'gap-0.5'}`}
      aria-label={`${TITLE.length - wrong.length} chances left`}
    >
      {[...TITLE].map((ch, i) => {
        const cut = i < wrong.length
        return (
          <div
            key={i}
            className={`relative grid place-items-center font-display font-extrabold ${
              big ? 'h-14 w-8 text-4xl sm:h-20 sm:w-12 sm:text-6xl' : 'h-6 w-4 text-base'
            }`}
          >
            <motion.span
              animate={{ opacity: cut ? 0.22 : 1, scale: cut ? 0.85 : 1, filter: cut ? 'blur(1px)' : 'blur(0px)' }}
              className={cut ? 'text-muted' : 'text-gradient'}
              style={!cut && big ? { filter: 'drop-shadow(0 4px 18px color-mix(in oklab, var(--accent) 45%, transparent))' } : undefined}
            >
              {ch}
            </motion.span>
            <AnimatePresence>
              {cut && (
                <>
                  <motion.span
                    key="slash"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    className="absolute top-1/2 left-[-10%] h-[3px] w-[120%] origin-left -rotate-[24deg] rounded-full bg-bad"
                    style={{ boxShadow: '0 0 10px var(--bad)' }}
                  />
                  {big && (
                    <motion.span
                      key="letter"
                      initial={{ y: -40, opacity: 0, scale: 1.8, rotate: -20 }}
                      animate={{ y: 0, opacity: 1, scale: 1, rotate: -8 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 15, delay: 0.1 }}
                      className="absolute -top-1 -right-1 grid h-6 w-6 place-items-center rounded-md bg-bad font-sans text-sm font-black text-white shadow-lg sm:h-7 sm:w-7 sm:text-base"
                    >
                      {wrong[i]}
                    </motion.span>
                  )}
                </>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </motion.div>
  )
}

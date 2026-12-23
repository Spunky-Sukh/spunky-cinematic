import { motion } from 'motion/react'
import { useState } from 'react'
import { MAX_HINT_LENGTH, MAX_MOVIE_LENGTH, normalizeMovie, validateMovie } from '../game/engine'
import { play } from '../lib/sound'

const HINT_IDEAS = ['Bollywood', 'Hollywood', 'Animated', 'Sci-fi', 'Horror', 'Comedy', '90s', '2000s', '2010s', 'Superhero']

export function MovieInput({
  title,
  subtitle,
  submitLabel = 'Lock movie',
  onSubmit,
}: {
  title: string
  subtitle?: string
  submitLabel?: string
  onSubmit: (movie: string, hint: string) => void
}) {
  const [movie, setMovie] = useState('')
  const [hint, setHint] = useState('')
  const [show, setShow] = useState(false)
  const [touched, setTouched] = useState(false)
  const error = validateMovie(movie)
  const preview = normalizeMovie(movie)

  return (
    <motion.form
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass mx-auto w-full max-w-lg space-y-5 rounded-3xl p-6 sm:p-8"
      onSubmit={(e) => {
        e.preventDefault()
        setTouched(true)
        if (error) return
        play('pop')
        onSubmit(movie, hint)
      }}
    >
      <div className="text-center">
        <h2 className="font-display text-4xl tracking-wide">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>

      <label className="block space-y-2">
        <span className="text-sm font-semibold">Movie name</span>
        <div className="relative">
          <input
            className="input pr-14 text-lg font-semibold tracking-wide uppercase"
            type={show ? 'text' : 'password'}
            autoComplete="off"
            spellCheck={false}
            maxLength={MAX_MOVIE_LENGTH}
            placeholder="e.g. Hatim"
            value={movie}
            onChange={(e) => setMovie(e.target.value)}
            onBlur={() => setTouched(true)}
            autoFocus
          />
          <button
            type="button"
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg px-2 py-1 text-sm text-muted hover:text-fg"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide movie name' : 'Show movie name'}
          >
            {show ? '🙈' : '👁️'}
          </button>
        </div>
        <div className="flex min-h-5 items-center justify-between text-xs">
          {touched && error ? <span className="text-bad">{error}</span> : <span className="text-muted">Hidden from onlookers. Letters A–Z are guessed; numbers & symbols are shown.</span>}
        </div>
        {preview && !error && (
          <div className="flex flex-wrap gap-1 font-mono text-sm text-muted" aria-hidden>
            {[...preview].map((c, i) => (
              <span key={i}>{c === ' ' ? '  ' : /[A-Z]/.test(c) ? '_' : c}</span>
            ))}
          </div>
        )}
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-semibold">
          Hint <span className="font-normal text-muted">(optional, e.g. genre or year)</span>
        </span>
        <input
          className="input"
          maxLength={MAX_HINT_LENGTH}
          placeholder="Fantasy · 2003"
          value={hint}
          onChange={(e) => setHint(e.target.value)}
        />
        <div className="flex flex-wrap gap-1.5">
          {HINT_IDEAS.map((h) => (
            <button
              type="button"
              key={h}
              className="chip transition hover:bg-accent/25"
              onClick={() => setHint((cur) => (cur ? `${cur} · ${h}` : h).slice(0, MAX_HINT_LENGTH))}
            >
              + {h}
            </button>
          ))}
        </div>
      </label>

      <button type="submit" className="btn btn-primary w-full text-lg" disabled={touched && !!error}>
        🎬 {submitLabel}
      </button>
    </motion.form>
  )
}

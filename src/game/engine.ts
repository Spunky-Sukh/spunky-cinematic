/**
 * Pure game rules for a single guessing board. No React, no networking:
 * the same functions power local play and the online room host.
 */

export const TITLE = 'CINEMATIC'
export const MAX_WRONG = TITLE.length // 9 chances
export const MAX_GOLDEN = 3
export const MAX_MOVIE_LENGTH = 60
export const MAX_HINT_LENGTH = 40

export type Status = 'playing' | 'won' | 'lost' | 'surrendered'

export interface Board {
  movie: string // normalized, uppercase
  hint: string
  guessed: string[] // every letter tried, in order
  wrong: string[] // wrong letters, in order (each one cuts a CINEMATIC letter)
  goldenLeft: number
  goldenWrong: string[] // wrong full-title attempts
  status: Status
}

export type CellKind = 'letter' | 'space' | 'other'

export interface Cell {
  c: string | null // null = hidden letter
  kind: CellKind
  missed?: boolean // revealed at the end but never guessed
}

export interface BoardView {
  cells: Cell[]
  guessed: string[]
  wrong: string[]
  goldenLeft: number
  goldenWrong: string[]
  status: Status
  hint: string
  movie: string | null // only once revealed
  revealed: number
  total: number
}

export interface Progress {
  revealed: number
  total: number
  wrong: number
  goldenLeft: number
  status: Status
}

const isLetter = (ch: string) => ch >= 'A' && ch <= 'Z'

/** Uppercase, strip accents, collapse whitespace, cap the length. */
export function normalizeMovie(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_MOVIE_LENGTH)
}

/** Comparison key for full-title guesses: letters and digits only. */
export function titleKey(raw: string): string {
  return normalizeMovie(raw).replace(/[^A-Z0-9]+/g, '')
}

export function validateMovie(raw: string): string | null {
  const m = normalizeMovie(raw)
  if (!m) return 'Enter a movie name'
  if (![...m].some(isLetter)) return 'The movie needs at least one letter'
  if (m.length < 2) return 'That is a bit short'
  return null
}

export function createBoard(movie: string, hint = ''): Board {
  return {
    movie: normalizeMovie(movie),
    hint: hint.trim().slice(0, MAX_HINT_LENGTH),
    guessed: [],
    wrong: [],
    goldenLeft: MAX_GOLDEN,
    goldenWrong: [],
    status: 'playing',
  }
}

const uniqueLetters = (movie: string) => new Set([...movie].filter(isLetter))

export const isFinished = (b: Board) => b.status !== 'playing'
export const lettersLocked = (b: { wrong: string[] }) => b.wrong.length >= MAX_WRONG

function isSolved(b: Board) {
  for (const l of uniqueLetters(b.movie)) if (!b.guessed.includes(l)) return false
  return true
}

function settle(b: Board): Board {
  if (b.status !== 'playing') return b
  if (isSolved(b)) return { ...b, status: 'won' }
  if (lettersLocked(b) && b.goldenLeft <= 0) return { ...b, status: 'lost' }
  return b
}

export type LetterOutcome = 'hit' | 'miss' | 'ignored'

export function guessLetter(b: Board, raw: string): { board: Board; outcome: LetterOutcome } {
  const l = raw.toUpperCase()
  if (b.status !== 'playing' || l.length !== 1 || !isLetter(l) || b.guessed.includes(l) || lettersLocked(b)) {
    return { board: b, outcome: 'ignored' }
  }
  const hit = b.movie.includes(l)
  const next: Board = {
    ...b,
    guessed: [...b.guessed, l],
    wrong: hit ? b.wrong : [...b.wrong, l],
  }
  return { board: settle(next), outcome: hit ? 'hit' : 'miss' }
}

export type FullOutcome = 'correct' | 'wrong' | 'ignored'

export function guessFull(b: Board, text: string): { board: Board; outcome: FullOutcome } {
  const key = titleKey(text)
  if (b.status !== 'playing' || b.goldenLeft <= 0 || !key) return { board: b, outcome: 'ignored' }
  if (key === titleKey(b.movie)) {
    return { board: { ...b, status: 'won' }, outcome: 'correct' }
  }
  const next: Board = {
    ...b,
    goldenLeft: b.goldenLeft - 1,
    goldenWrong: [...b.goldenWrong, normalizeMovie(text)],
  }
  return { board: settle(next), outcome: 'wrong' }
}

export function surrender(b: Board): Board {
  return b.status === 'playing' ? { ...b, status: 'surrendered' } : b
}

/** Force-finish an unfinished board (e.g. timer ran out). */
export function timeUp(b: Board): Board {
  return b.status === 'playing' ? { ...b, status: 'lost' } : b
}

export function progressOf(b: Board): Progress {
  const letters = [...b.movie].filter(isLetter)
  const revealed = b.status === 'won' ? letters.length : letters.filter((l) => b.guessed.includes(l)).length
  return { revealed, total: letters.length, wrong: b.wrong.length, goldenLeft: b.goldenLeft, status: b.status }
}

export function toView(b: Board, reveal = isFinished(b)): BoardView {
  const won = b.status === 'won'
  const cells: Cell[] = [...b.movie].map((ch) => {
    if (ch === ' ') return { c: ' ', kind: 'space' }
    if (!isLetter(ch)) return { c: ch, kind: 'other' }
    const known = won || b.guessed.includes(ch)
    if (known) return { c: ch, kind: 'letter' }
    return reveal ? { c: ch, kind: 'letter', missed: true } : { c: null, kind: 'letter' }
  })
  const p = progressOf(b)
  return {
    cells,
    guessed: b.guessed,
    wrong: b.wrong,
    goldenLeft: b.goldenLeft,
    goldenWrong: b.goldenWrong,
    status: b.status,
    hint: b.hint,
    movie: reveal ? b.movie : null,
    revealed: p.revealed,
    total: p.total,
  }
}

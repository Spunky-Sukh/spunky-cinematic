const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // no 0/O/1/I/L

export const CODE_LENGTH = 6

export function makeRoomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH))
  return [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('')
}

export function cleanCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH)
}

export function roomLink(code: string): string {
  const { origin, pathname } = window.location
  return `${origin}${pathname}#/room/${code}`
}

const NAME_KEY = 'cinematic:name'
export const loadName = () => localStorage.getItem(NAME_KEY) ?? ''
export const saveName = (n: string) => localStorage.setItem(NAME_KEY, n)
export const cleanName = (n: string) => n.replace(/\s+/g, ' ').trim().slice(0, 16)

/** Per-tab identity, so refreshing the tab rejoins the same seat. */
export function playerToken(): string {
  const key = 'cinematic:token'
  let t = sessionStorage.getItem(key)
  if (!t) {
    t = crypto.randomUUID()
    sessionStorage.setItem(key, t)
  }
  return t
}

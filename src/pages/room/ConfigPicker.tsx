import { TIMER_OPTIONS, type RoomConfig } from '../../net/protocol'

export function ConfigPicker({ config, onChange, disabled }: { config: RoomConfig; onChange: (c: RoomConfig) => void; disabled?: boolean }) {
  const opt = (active: boolean) =>
    `flex-1 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active ? 'bg-accent text-[var(--on-accent,#fff)] shadow-lg' : 'bg-fg/5 hover:bg-fg/10'} disabled:cursor-not-allowed disabled:opacity-60`
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold">Round ends when…</p>
      <div className="flex gap-2">
        <button type="button" disabled={disabled} className={opt(config.endMode === 'all')} onClick={() => onChange({ ...config, endMode: 'all' })}>
          ✅ Everyone finishes
        </button>
        <button type="button" disabled={disabled} className={opt(config.endMode === 'timer')} onClick={() => onChange({ ...config, endMode: 'timer' })}>
          ⏱️ Timer runs out
        </button>
      </div>
      {config.endMode === 'timer' && (
        <div className="flex gap-2">
          {TIMER_OPTIONS.map((s) => (
            <button key={s} type="button" disabled={disabled} className={opt(config.timerSec === s)} onClick={() => onChange({ ...config, timerSec: s })}>
              {s / 60} min
            </button>
          ))}
        </div>
      )}
      <p className="text-xs text-muted">
        {config.endMode === 'timer'
          ? 'The round also ends early if everyone finishes before time is up.'
          : 'The giver or admin can still end a round early if someone is stuck.'}
      </p>
    </div>
  )
}

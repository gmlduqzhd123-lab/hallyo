import { eventOptions, isRelay, normalizeEventName } from '@/lib/record-import'

export function EventPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const selected = normalizeEventName(value)
  return <div className="flex flex-wrap gap-2">
    {eventOptions.filter(o => !isRelay(o.key)).map(event => (
      <button key={event.key} type="button" onClick={() => onChange(event.key)}
        aria-pressed={selected === event.key}
        className="px-3 py-2 rounded-2xl text-sm font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 aria-pressed:bg-primary aria-pressed:text-white">
        {event.label}
      </button>
    ))}
    <select aria-label="단체전 종목" value={isRelay(selected) ? selected : ''}
      onChange={e => onChange(e.target.value)}
      className="min-h-11 w-full px-3 text-sm border rounded-xl bg-slate-50">
      <option value="">단체전 선택</option>
      {eventOptions.filter(o => isRelay(o.key)).map(o => <option key={o.key} value={o.key}>{o.label}</option>)}
    </select>
  </div>
}

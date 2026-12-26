'use client'

import { useId } from 'react'
import { splitTime, joinTime, timeProblem } from '@/lib/swim-times'
import { formatTimeSeconds, parseTimeInput } from '@/utils/time'

type Props = {
  value?: string
  onChange: (next: string) => void
  label?: string
  error?: string
  inputRef?: React.Ref<HTMLInputElement>
}

export function SwimTimeInput({ value = '', onChange, label = '기록', error, inputRef }: Props) {
  const parts = splitTime(value)
  const id = useId()
  const problem = value ? timeProblem(value) : error

  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className="grid grid-cols-3 gap-1.5">
        {['분', '초', '1/100초'].map((unit, index) => (
          <label key={unit} className="block text-xs font-semibold text-slate-600">
            {unit}
            <input ref={index === 1 ? inputRef : undefined} inputMode="numeric" autoComplete="off"
              aria-label={label + ' ' + unit} aria-invalid={!!problem} aria-describedby={id}
              className="w-full text-center mt-1 h-11 bg-white border rounded-xl text-base text-slate-900 tabular-nums aria-invalid:border-rose-500"
              placeholder={index === 0 ? '0' : '00'} value={parts[index]}
              onPaste={e => {
                const text = e.clipboardData.getData('text').trim()
                if (/^(?:\d{1,3}:)?\d{1,2}\.\d{1,2}$/.test(text)) {
                  e.preventDefault()
                  onChange(text)
                }
              }}
              onChange={e => {
                const next = e.target.value
                if (!/^\d*$/.test(next) || next.length > (index === 0 ? 3 : 2)) return
                onChange(joinTime(parts.map((part, i) => i === index ? next : part)))
              }}
            />
          </label>
        ))}
      </div>
      <p id={id} aria-live="polite" className={'text-xs mt-1 font-semibold ' + (problem ? 'text-rose-700' : 'text-teal-800')}>
        {problem || (value && '기록 ' + formatTimeSeconds(parseTimeInput(value)) + '초')}
      </p>
    </fieldset>
  )
}

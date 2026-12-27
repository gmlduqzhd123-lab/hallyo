'use client'

import { useState } from 'react'
import { Copy } from 'lucide-react'
import { todayKorea } from '@/lib/program/season'

// 선수 계정과 선수 명단을 이름으로 자동 연결하지 않는다.
export function Reflection() {
  const [date, setDate] = useState(todayKorea)
  const [goal, setGoal] = useState('')
  const [voice, setVoice] = useState('')
  const [next, setNext] = useState('')
  const [result, setResult] = useState('')
  const summary = [
    date, goal.trim() && '오늘의 목표 · ' + goal.trim(), voice.trim() && '선수 소감 · ' + voice.trim(),
    next.trim() && '다음에 해 볼 일 · ' + next.trim(),
  ].filter(Boolean).join('\n')
  const box = 'block w-full mt-2 p-3 rounded-xl border border-slate-200 bg-slate-50 text-base'
  return <details className="panel p-5 text-sm space-y-4">
    <summary className="cursor-pointer text-lg text-accent-navy">나의 훈련 목표와 소감</summary>
    <p>고치고 싶은 동작 하나를 정하고, 훈련 뒤 어떤 점이 달라졌는지 적어 보세요.</p>
    <form className="space-y-3" autoComplete="off" onChange={() => setResult('')} onSubmit={async e => {
      e.preventDefault()
      try {
        await navigator.clipboard.writeText(summary)
        setResult('복사했어요. 코치님에게 직접 보여 주거나 전달하세요.')
      } catch { setResult('아래 글을 선택해서 복사해 주세요.') }
    }}>
      <label className="block">훈련일<input className={box} type="date" required value={date} onChange={e => setDate(e.target.value)} /></label>
      <label className="block">오늘의 목표<input className={box} maxLength={200} placeholder="턴을 한 뒤 첫 팔 동작 이어 가기" value={goal} onChange={e => setGoal(e.target.value)} /></label>
      <label className="block">선수 소감<textarea className={box} rows={3} maxLength={800} value={voice} onChange={e => setVoice(e.target.value)} /></label>
      <label className="block">다음에 해 볼 일<input className={box} maxLength={200} value={next} onChange={e => setNext(e.target.value)} /></label>
      <p className="text-slate-600">화면을 벗어나면 지워져요. 코치님에게 자동으로 전송되지 않아요.</p>
      <button className="utility text-primary disabled:opacity-50" disabled={!goal.trim() && !voice.trim() && !next.trim()}>
        <Copy size={16} /> 목표 카드 복사
      </button>
      {result && <div role="status" className="space-y-2"><p>{result}</p>
        <p className="select-all whitespace-pre-wrap rounded-xl bg-sky-50 p-3">{summary}</p>
      </div>}
    </form>
  </details>
}

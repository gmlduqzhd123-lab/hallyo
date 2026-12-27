'use client'

import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { CalendarPlus } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { addTrainingWeek } from '@/app/actions/program'
import { defaultWeek, trainingDates, type Weekly } from '@/lib/program/week'
import { todayKorea } from '@/lib/program/season'
import { week } from '@/lib/program/journal'

const input = 'rounded-xl px-3 py-2.5 border bg-slate-50 w-full min-w-0 text-sm'
export function WeeklyTraining() {
  const [show, setShow] = useState(false)
  const [plan, setPlan] = useState<Weekly>(() => defaultWeek(todayKorea()))
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const cache = useQueryClient()
  const dates = plan.monday && plan.weeks > 0 && plan.weeks <= 8 ? trainingDates(plan) : []
  const update = (i: number, fields: Partial<Weekly['days'][number]>) =>
    setPlan({ ...plan, days: plan.days.map((d, idx) => idx === i ? { ...d, ...fields } : d) })

  async function submit() {
    setSaving(true)
    setStatus('')
    try {
      const result = await addTrainingWeek(plan)
      if ('error' in result) setStatus(result.error)
      else {
        setStatus(result.count + '회 등록 · 기존 일정 ' + result.kept + '회 유지')
        for (const key of ['schedules', 'schedules-all']) cache.invalidateQueries({ queryKey: [key] })
      }
    } catch {
      setStatus('등록 여부를 확인할 수 없습니다. 달력을 확인하세요.')
    } finally { setSaving(false) }
  }
  return <>
    <button type="button" className="utility text-primary" onClick={() => { setShow(true); setStatus('') }}>
      <CalendarPlus size={18} /> 주간 반복 등록
    </button>
    <Modal isOpen={show} title="주간 훈련 일정" onClose={() => { if (!saving) setShow(false) }}>
      <form className="space-y-4 text-sm break-keep" onSubmit={e => { e.preventDefault(); void submit() }}>
        <p className="text-slate-600">연간 계획의 예시를 수정해 등록하세요. 같은 날 같은 반과 훈련 구분으로 만든 일정은 유지합니다.</p>
        <div className="grid grid-cols-2 gap-3">
          <label className="min-w-0">시작일 (월요일)<input required type="date" className={input} value={plan.monday} onChange={e => setPlan({ ...plan, monday: e.target.value })} /></label>
          <label>주 수 (1~8)<input type="number" min="1" max="8" className={input} required value={plan.weeks || ''} onChange={e => setPlan({ ...plan, weeks: Number(e.target.value) })} /></label>
          <label>훈련반<select className={input} value={plan.group} onChange={e => setPlan({ ...plan, group: e.target.value as Weekly['group'] })}>
            {['기초반', '선수반', '합동'].map(n => <option key={n}>{n}</option>)}</select></label>
          <label>훈련 구분<select className={input} value={plan.type} onChange={e => setPlan({ ...plan, type: e.target.value as Weekly['type'] })}>
            {['정규훈련', '특별훈련', '전지훈련', '지역훈련', '지상훈련'].map(n => <option key={n}>{n}</option>)}</select></label>
        </div>
        <label className="block">훈련 장소<input required maxLength={100} className={input} value={plan.location} onChange={e => setPlan({ ...plan, location: e.target.value })} /></label>
        {plan.days.map((day, i) => <div className="flex items-center flex-wrap gap-2" key={i}>
          <label className="flex items-center gap-2"><input type="checkbox" checked={day.active} onChange={e => update(i, { active: e.target.checked })} />{week[i][0]}요일</label>
          <select className="rounded-lg border px-3 py-2" aria-label={week[i][0] + '요일 강도'} disabled={!day.active} value={day.intensity}
            onChange={e => update(i, { intensity: e.target.value as Weekly['days'][number]['intensity'] })}>
            {['약', '중', '강'].map(n => <option key={n}>{n}</option>)}
          </select>
          {day.active && <input className={input} aria-label={week[i][0] + '요일 연습'} maxLength={300} required value={day.exercise} onChange={e => update(i, { exercise: e.target.value })} />}
        </div>)}
        <p className="text-slate-600">훈련 일정은 승인된 회원이 봅니다. 개인별 컨디션과 출결은 지도진 전용 일지에 기록하세요.</p>
        {dates.length > 0 && <p>{dates[0].date} ~ {dates[dates.length - 1].date}</p>}
        {status && <p role="status" className="text-primary">{status}</p>}
        <button className="w-full bg-primary py-3 text-white rounded-xl disabled:opacity-50" disabled={saving || !dates.length}>
          {saving ? '저장 중…' : dates.length + '회 일정 등록'}</button>
      </form>
    </Modal>
  </>
}

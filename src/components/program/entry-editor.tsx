'use client'

import Link from 'next/link'
import { useState } from 'react'
import { CheckCircle2, ClipboardList, ExternalLink } from 'lucide-react'
import { formatTimeSeconds } from '@/utils/time'
import { attendance, fields, sections, type Field } from '@/lib/program/fields'
import { athleteRequired, blankEntry, compareTimes, entrySchema, suggestRace, trainingDefaults, type Entry, type Reference, type Person, type Session } from '@/lib/program/journal'
import { findResult, podium } from '@/lib/program/season'
import { splitPlan } from '@/lib/plan-format'

export function TimeReview({ item, data }: { item: Entry; data: Reference }) {
  const v = item.values
  const { last, previous, delta } = compareTimes(data.records, item.athlete, v.event, v.round, item.schedule)
  return <div className="col-span-full rounded-xl bg-sky-50 p-4 text-sm text-accent-navy space-y-2">
    {!last ? <p>{item.athlete ? '선택한 조건에 맞는 개인전 기록이 없습니다. 대회와 종목, 경기 구분을 확인하세요.' : '선수를 선택하면 같은 종목의 기록을 비교합니다.'}</p> :
      <>
        <div className="flex justify-between gap-3 flex-wrap">
          {[previous, last].map((r, i) => r && <div key={r.id} className="flex-1 min-w-32">
            <p className="text-xs text-slate-600">{i ? item.schedule ? '선택' : '최근' : '이전'} {v.round} · {r.record_date}</p>
            <p className="text-xs">{data.schedules.find(s => s.id === r.schedule_id)?.title}</p>
            <p className="text-xl">{formatTimeSeconds(r.record_time)} {r.rank ? <small className="text-sm"> · {r.rank}위</small> : null}</p>
          </div>)}
          {delta !== null && <p className="self-end text-primary">{delta === 0 ? '같은 기록' : Math.abs(delta).toFixed(2) + '초 ' + (delta > 0 ? '단축' : '증가')}</p>}
        </div>
        <Link className="inline-flex items-center gap-2 text-primary underline" href={'/dashboard/record-analysis?athleteId=' + item.athlete} target="_blank">
          선수 기록 분석 <ExternalLink size={14} />
        </Link>
      </>}
  </div>
}

function Question({ field, value, change }: { field: Field; value: string; change: (s: string) => void }) {
  const { type, label, required } = field
  if (type === 'check') return <label className="flex items-center gap-2 rounded-xl border px-3 py-3">
    <input type="checkbox" checked={value === '1'} onChange={e => change(e.target.checked ? '1' : '')} />{label}
  </label>
  const common = { value, required, 'aria-label': label, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => change(e.target.value) }
  return <label className={'block min-w-0 ' + (type === 'note' ? 'col-span-full' : '')}>{label}{required && <span className="text-primary"> *</span>}
    {type === 'select' ? <select {...common}>{field.choices?.map(x => <option key={x}>{x}</option>)}</select>
      : type === 'note' ? <textarea {...common} rows={3} placeholder={field.hint} maxLength={1500} />
        : type === 'date' ? <input type="date" {...common} />
          : type === 'number' || type === 'time' ? <input type="number" min={type === 'time' ? 0.01 : 0} max={type === 'time' ? 9999.99 : 99999} step={type === 'time' ? 0.01 : 1} {...common} />
            : <input {...common} placeholder={field.hint} maxLength={200} />}
  </label>
}

export function playerName(p: Person) {
  return p.name + (p.graduated_year ? ' · ' + p.graduated_year + ' 졸업' : p.grade ? ' · ' + p.grade + '학년' : '')
}

function Roll({ item, data, update, schedule }: {
  item: Entry; data: Reference; update: (x: Entry) => void; schedule?: Session
}) {
  const states = attendance[item.kind]
  if (!states) return null
  const attendees = data.athletes.filter(p => !p.graduated_year || item.marks[p.id] || schedule?.participants?.includes(p.id))
  const marks = Object.values(item.marks)
  function change(id: string, field: 'status' | 'note', value: string) {
    const edited = { ...item.marks }
    const row = { ...(edited[id] ?? { status: '', note: '' }), [field]: value }
    if (row.status || row.note) edited[id] = row
    else delete edited[id]
    update({ ...item, marks: edited })
  }

  return <details className="col-span-full rounded-xl border px-3 py-3">
    <summary className="cursor-pointer text-primary">{item.kind === 'training' ? '출결과 컨디션' : item.kind === 'meet' ? '출전 종목과 변경 내역' : '참여 선수 확인'} · {marks.length}명 작성</summary>
    <p className="my-3 text-xs text-slate-600">{states.map(s => s + ' ' + marks.filter(m => m.status === s).length + '명').join(' · ')}</p>
    {item.kind === 'meet' && <p className="mb-3 text-slate-600">계획 명단에는 ‘예정’을 표시했습니다. 실제 출전 여부와 출전 종목은 확인 후 기록하세요.</p>}
    <ul className="divide-y">
      {attendees.map(p => <li key={p.id} className="grid grid-cols-2 sm:grid-cols-[1fr_7rem_2fr] gap-2 py-2 items-center">
        <span>{playerName(p)}</span>
        <select aria-label={p.name + ' 상태'} value={item.marks[p.id]?.status || ''} onChange={e => change(p.id, 'status', e.target.value)}>
          <option value="">미확인</option>{states.map(n => <option key={n}>{n}</option>)}
        </select>
        <input className="col-span-full sm:col-span-1" aria-label={p.name + ' 메모'} maxLength={200}
          placeholder={item.kind === 'training' ? '컨디션·참여 내용' : item.kind === 'meet' ? '종목·변경 사항' : '확인 사항'}
          value={item.marks[p.id]?.note || ''} onChange={e => change(p.id, 'note', e.target.value)} />
      </li>)}
    </ul>
  </details>
}

function MeetSummary({ session, data }: { session: Session; data: Reference }) {
  const records = data.records.filter(r => r.schedule_id === session.id)
  const result = findResult(session)
  const stats = podium(records)
  const plan = splitPlan(session.description).rows.filter(r => ['인원', '기간', '교통', '출발', '귀가'].includes(r.key))
  return <div className="col-span-full rounded-xl bg-sky-50 p-4 text-sm space-y-2">
    <Link className="inline-flex items-center gap-1 text-primary underline" target="_blank" href={'/dashboard/competitions/' + session.id}>
      참가계획·숙소·식당·경기결과 열기 <ExternalLink size={15} />
    </Link>
    {plan.map((r, i) => <p key={i}>{r.key} · {r.value}</p>)}
    {result && <p className="text-primary">활동 기록 · {result.detail}</p>}
    {records.length ? <p>앱에 기록된 결승 기준 · 입상 선수 {stats.winners}명 · 금 {stats.places[0]} · 은 {stats.places[1]} · 동 {stats.places[2]}</p>
      : <p>앱에 선수별 경기기록이 없습니다.</p>}
    <p className="text-xs text-slate-600">단체전은 팀당 한 번 셉니다. 실제 출전 인원과 전체 입상자 수는 확인된 값만 적으세요.</p>
  </div>
}

export function EntryEditor({ initial, data, onSave, cancel, busy }: {
  initial: Entry; data: Reference; onSave: (x: Entry) => Promise<string | void>; cancel: () => void; busy: boolean
}) {
  const [item, update] = useState(initial)
  const [problem, setProblem] = useState('')
  const { kind, values: v } = item
  const mustSelect = athleteRequired(kind)
  const sessions = data.schedules.filter(s => s.type === (kind === 'training' ? 'training' : 'competition'))
  const schedule = sessions.find(s => s.id === item.schedule)
  const useSchedule = ['step', 'training', 'meet', 'study', 'safety'].includes(kind)
  function selectSchedule(id: string) {
    const s = sessions.find(m => m.id === id)
    if ((kind === 'meet' || kind === 'training') && s && !item.revision) {
      if (!confirm('선택한 일정으로 날짜와 입력 항목을 다시 채울까요?')) return
      update({ ...blankEntry(kind, s.date, item.athlete, s, data), id: item.id })
    } else update(suggestRace({ ...item, schedule: id }, data.records))
  }
  return <form className="panel p-4 sm:p-6 space-y-4 text-sm" onSubmit={async e => {
    e.preventDefault()
    if (busy) return
    setProblem('')
    const parsed = entrySchema.safeParse(item)
    if (!parsed.success) return setProblem(parsed.error.issues[0].message)
    const issue = await onSave(parsed.data)
    if (issue) setProblem(issue)
  }}>
    <div className="flex justify-between items-center flex-wrap gap-2">
      <h2 className="text-xl text-accent-navy flex gap-2 items-center"><ClipboardList size={21} />{sections[kind]} {item.revision ? '수정' : '작성'}</h2>
      <span className="text-xs text-slate-500">* 필수 항목</span>
    </div>
    <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2 min-w-0 items-start">
      {useSchedule && <label className="col-span-full min-w-0">{kind === 'training' ? '연결할 훈련 일정' : '관련 대회'}{kind === 'meet' && ' *'}
        <select aria-label="연결 일정" required={kind === 'meet'} value={item.schedule} onChange={e => selectSchedule(e.target.value)}>
          <option value="">{kind === 'meet' ? '대회 선택' : '연결 안 함'}</option>
          {sessions.map(s => <option key={s.id} value={s.id}>{s.date} · {s.title}</option>)}
        </select>
      </label>}
      {kind === 'meet' && schedule && <MeetSummary session={schedule} data={data} />}
      <label className="min-w-0">활동일 *
        <input required aria-label="활동일" type="date" value={item.date} onChange={e => update({ ...item, date: e.target.value })} />
      </label>
      {(mustSelect || kind === 'career' || kind === 'recruit' || kind === 'training') && <label>{kind === 'training' ? '개별 과제 선수' : '연결 선수'}{mustSelect && ' *'}
        <select required={mustSelect} aria-label="연결 선수" value={item.athlete} onChange={e => update(suggestRace({ ...item, athlete: e.target.value }, data.records))}>
          <option value="">{mustSelect ? '선수 선택' : '연결 안 함'}</option>
          {data.athletes.map(p => <option key={p.id} value={p.id}>{playerName(p)}</option>)}
        </select>
      </label>}
      {kind === 'training' && <button type="button" className="utility text-primary self-end" onClick={() => {
        if (confirm('단계별 운동과 강도를 요일별 기본값으로 바꿀까요?')) update({ ...item, values: { ...v, ...trainingDefaults(item.date) } })
      }}>요일별 기본 훈련 불러오기</button>}
      {fields[kind].flatMap(field => [
        field.heading && <h3 key={field.id + '-head'} className="col-span-full text-base text-accent-navy pt-4 border-t mt-1">{field.heading}</h3>,
        <Question key={field.id} field={field} value={v[field.id] ?? ''} change={value => update({ ...item, values: { ...v, [field.id]: value } })} />,
        field.id === 'swimmers' && Number(v.lanes) > 0 && v.swimmers && <p className="col-span-full text-primary" key="lanes">
          레인당 평균 {(Number(v.swimmers) / Number(v.lanes)).toFixed(1)}명 · 출발 간격과 동선을 확인하세요.
        </p>,
        kind === 'step' && field.id === 'round' && <TimeReview key="times" item={item} data={data} />,
        field.id === 'measured' && v.measured && v.goal && <p key="split" className="col-span-full text-primary">
          구간 목표 대비 {Math.abs(Number(v.measured) - Number(v.goal)).toFixed(2)}초 {Number(v.measured) > Number(v.goal) ? '느림' : Number(v.measured) < Number(v.goal) ? '빠름' : '차이'}
        </p>,
      ])}
      <Roll item={item} data={data} update={update} schedule={schedule} />
    </fieldset>
    {problem && <p role="alert" className="text-rose-700">{problem}</p>}
    <div className="flex gap-2">
      <button type="button" className="utility flex-1" disabled={busy} onClick={cancel}>취소</button>
      <button className="utility flex-[2] bg-primary text-white hover:bg-blue-800" disabled={busy}><CheckCircle2 size={17} />{busy ? '저장 중…' : '일지 저장'}</button>
    </div>
  </form>
}

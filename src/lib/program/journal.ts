import { z } from 'zod'
import { attendance, fields, kinds, type Kind } from './fields'
import { individualEvents, isRelay, normalizeEventName } from '../record-import'
import type { AthleteSummary, Schedule, SwimRecord } from '@/types/database'
import { findResult, schoolYear } from './season'
import { splitPlan } from '../plan-format'

export type Session = Pick<Schedule, 'id' | 'type' | 'title' | 'date' | 'end_date' | 'location' | 'description' | 'participants'>
export type Person = Pick<AthleteSummary, 'id' | 'name' | 'grade' | 'graduated_year'>
export type Reference = { athletes: Person[]; schedules: Session[]; records: SwimRecord[] }
export type Mark = { status: string; note: string }
const ref = z.union([z.uuid(), z.literal('')])
const entry = z.object({
  id: z.uuid(), revision: z.number().int().nonnegative(), date: z.iso.date(), kind: z.enum(kinds),
  athlete: ref, schedule: ref,
  values: z.record(z.string().max(25), z.string().max(1500)),
  marks: z.record(z.uuid(), z.object({ status: z.string().max(15), note: z.string().max(200) })),
}).strict()
export type Entry = z.infer<typeof entry>
export const athleteRequired = (kind: Kind) => kind === 'step' || kind === 'study'

export const entrySchema = entry.superRefine((row, ctx) => {
  const issue = (message: string) => ctx.addIssue({ code: 'custom', message })
  const { values: v, kind } = row
  if (athleteRequired(kind) && !row.athlete) issue('선수를 선택하세요.')
  if (kind === 'meet' && !row.schedule) issue('대회를 선택하세요.')
  if (row.schedule && ['career', 'recruit'].includes(kind)) issue('일정을 연결할 수 없는 일지입니다.')
  if (row.athlete && ['meet', 'safety'].includes(kind)) issue('개별 참여 내역에 선수를 표시하세요.')
  if (Object.keys(v).some(key => !fields[kind].some(f => f.id === key))) issue('지원하지 않는 입력 항목입니다.')
  for (const f of fields[kind]) {
    const text = (v[f.id] ?? '').trim()
    if (!text && !f.required) continue
    if (!text || (f.type !== 'note' && text.length > 200) || (f.choices && !f.choices.includes(text)) ||
        (f.type === 'number' && !/^\d{1,5}$/.test(text)) ||
        (f.type === 'date' && !z.iso.date().safeParse(text).success) ||
        (f.type === 'time' && (!/^\d{1,4}(\.\d{1,2})?$/.test(text) || Number(text) <= 0)) ||
        (f.type === 'check' && text !== '1')) issue(f.label + ' 항목을 확인하세요.')
  }
  if (kind === 'step' && v.next && v.next < row.date) issue('점검일은 지도일 이후로 정하세요.')
  if (kind === 'meet' && v.actual && Number(v.winners) > Number(v.actual)) issue('입상 선수가 출전 인원보다 많습니다.')
  if (kind === 'recruit' && v.status === '입부' && v.group === '미정') issue('입부할 반을 선택하세요.')
  const marks = Object.values(row.marks)
  if (marks.length > 200 || (marks.length && !attendance[kind]) ||
      marks.some(m => m.status && !attendance[kind]?.includes(m.status))) issue('선수별 표시를 확인하세요.')
  if (kind === 'safety' && v.count && marks.filter(m => ['참석', '이수'].includes(m.status)).length > Number(v.count)) {
    issue('참석 또는 이수 표시한 선수가 참여 인원보다 많습니다.')
  }
  if (kind === 'meet' && v.actual && marks.filter(m => m.status === '출전').length > Number(v.actual)) {
    issue('출전 표시한 선수가 실제 출전 인원보다 많습니다.')
  }
})

export function validReferences(data: Entry, db: Reference) {
  const schedule = db.schedules.find(m => m.id === data.schedule)
  const people = new Set(db.athletes.map(p => p.id))
  return (!data.schedule || schedule?.type === (data.kind === 'training' ? 'training' : 'competition')) &&
    (!data.athlete || people.has(data.athlete)) && Object.keys(data.marks).every(id => people.has(id))
}

export const week = [
  ['월', '중', '몸풀기, 저항 수영, 턴 연습'],
  ['화', '강', '드릴, 팔 동작, 출발 연습'],
  ['수', '약', '구간 반복, 속도, 핀 수영'],
  ['목', '중', '점진적 속도 증가, 유선형 자세, 턴 연습'],
  ['금', '강', '경기 거리별 구간 훈련, 출발과 저항 훈련'],
]
export function trainingDefaults(date: string) {
  const day = week[new Date(date + 'T00:00:00Z').getUTCDay() - 1]
  return { warm: '준비운동', fitness: '기초체력', intensity: day?.[1] ?? '중', technique: day?.[2] ?? '',
    strength: '보강운동', cool: '정리운동' }
}

export function blankEntry(kind: Kind, date: string, athlete = '', schedule?: Session, data?: Reference): Entry {
  const values: Record<string, string> = {}
  for (const field of fields[kind]) if (field.choices) values[field.id] = field.choices[0]
  if (kind === 'training') {
    Object.assign(values, trainingDefaults(date))
    if (schedule) {
      const [, group, type, intensity] = schedule.title.match(/^(기초반|선수반|합동) · (정규훈련|특별훈련|전지훈련|지역훈련|지상훈련) · (약|중|강)$/) ?? []
      if (group) Object.assign(values, { group, type, intensity, technique: schedule.description || values.technique })
    }
  }
  if (kind === 'meet' && schedule) {
    const stats = findResult(schedule)
    const counts = splitPlan(schedule.description).rows.find(r => r.key === '인원')
    values.planned = counts?.value.match(/선수 (\d+)명/)?.[1] ?? String(stats?.planned ?? (schedule.participants?.length || ''))
    values.actual = String(stats?.actual ?? '')
    values.winners = String(stats?.prizeWinners ?? '')
  }
  const marks: Record<string, Mark> = {}
  if (kind === 'meet') {
    for (const id of schedule?.participants ?? []) {
      if (!data || data.athletes.some(a => a.id === id)) marks[id] = { status: '예정', note: '' }
    }
  }
  const row = { id: crypto.randomUUID(), revision: 0, date, kind, athlete, schedule: schedule?.id ?? '', values, marks }
  return data ? suggestRace(row, data.records) : row
}

const byRecent = (a: SwimRecord, b: SwimRecord) => b.record_date.localeCompare(a.record_date) || b.id.localeCompare(a.id)

// 과제 입력 전에는 같은 종목의 이전 기록이 있는 경기를 먼저 제안한다.
export function suggestRace(row: Entry, records: SwimRecord[]): Entry {
  if (row.kind !== 'step' || !row.athlete || row.revision || row.values.target) return row
  const races = records.filter(r => r.athlete_id === row.athlete && Number(r.record_time) > 0 &&
    (r.match_type === '예선' || r.match_type === '결승') &&
    individualEvents.some(event => normalizeEventName(event) === normalizeEventName(r.event_name))).sort(byRecent)
  const choices = row.schedule ? races.filter(r => r.schedule_id === row.schedule) : races
  const race = choices.find(r => races.some(prev => prev.record_date < r.record_date &&
    normalizeEventName(prev.event_name) === normalizeEventName(r.event_name) && prev.match_type === r.match_type)) ?? choices[0]
  if (!race) return row
  const event = individualEvents.find(e => normalizeEventName(e) === normalizeEventName(race.event_name))!
  return { ...row, values: { ...row.values, event, round: race.match_type! } }
}

export function compareTimes(rows: SwimRecord[], athlete: string, event: string, round: string, schedule = '') {
  const all = rows.filter(r => r.athlete_id === athlete && !isRelay(r.event_name) &&
    normalizeEventName(r.event_name) === normalizeEventName(event) && r.match_type === round && Number(r.record_time) > 0)
    .sort(byRecent)
  const last = schedule ? all.find(r => r.schedule_id === schedule) : all[0]
  const previous = last && all.find(r => r.record_date < last.record_date)
  const delta = previous ? Math.round((Number(previous.record_time) - Number(last.record_time)) * 100) / 100 : null
  return { last, previous, delta }
}

export function journalTitle(e: Entry) {
  const v = e.values
  switch (e.kind) {
    case 'step': return [v.event, v.focus, v.target].join(' · ')
    case 'training': return [v.group, v.type, v.intensity].join(' · ')
    case 'meet': return '대회 운영'
    case 'study': return v.course + ' · ' + v.subject
    case 'recruit': return v.name + ' · ' + v.grade + ' · ' + v.group
    case 'safety': return v.topic
    case 'career': return v.topic + ' · ' + v.target
  }
}

export function yearMetrics(entries: Entry[], year: number) {
  const rows = entries.filter(e => schoolYear(e.date) === year)
  const by = (kind: Kind, status?: string) => rows.filter(r => r.kind === kind && (!status || r.values.status === status))
  const practice = by('training', '실시')
  const marks = practice.flatMap(e => Object.values(e.marks)).filter(m => m.status)
  const sumOf = (logs: Entry[], field: string) => logs.reduce((n, e) => n + Number(e.values[field] || 0), 0)
  return {
    practice: practice.length, minutes: sumOf(practice, 'minutes'), distance: sumOf(practice, 'distance'),
    missed: sumOf(by('study'), 'missed'), studied: sumOf(by('study', '이수'), 'hours'),
    present: marks.filter(m => ['출석', '지각', '조퇴'].includes(m.status)).length, marked: marks.length,
    step: by('step').length, achieved: by('step', '달성').length,
    study: by('study').length, confirmed: by('study', '이수').filter(e => e.values.teacher === '1').length,
    safety: by('safety', '실시').length, career: by('career', '완료').length,
    applicants: by('recruit').length, joined: by('recruit', '입부').length,
  }
}

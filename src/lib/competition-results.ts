import { createHash } from 'node:crypto'
import { z } from 'zod'
import type { AthleteSummary, Schedule, SwimRecord } from '@/types/database'
import { eventOptions, isRelay, normalizeEventName, parseRecordTime } from './record-import'

const round = z.enum(['예선', '결승'])
const columns = z.object({
  대회명: z.string().trim().min(2).max(150),
  기록일: z.iso.date(),
  이름: z.string().trim().min(1).max(40),
  성별: z.enum(['여', '남']),
  학년: z.coerce.number().int().min(1).max(6),
  종목: z.string().trim().min(1).max(50),
  경기구분: round,
  기록: z.string().trim().regex(/^(?:\d{1,3}:)?[0-5]?\d\.\d{2}$/),
  순위: z.coerce.number().int().min(1).max(9999),
})

export const resultsSchema = z.array(columns).min(1).max(500)
type Row = z.infer<typeof columns>
type Meet = Pick<Schedule, 'id' | 'title' | 'date' | 'end_date'>
type Entry = Pick<SwimRecord, 'athlete_id' | 'schedule_id' | 'record_date' | 'record_time' | 'rank' | 'match_type' | 'event_name'>
type Snapshot = { athletes: AthleteSummary[]; meets: Meet[]; records: Entry[] }

function meetKey(title: string, date: string) {
  return date.slice(0, 4) + '/' + title.replace(/\s/g, '').replace(/\(경영\)$/, '')
}

// 같은 파일을 동시에 저장해도 같은 기본 키가 사용됩니다. 충돌 시 덮어쓰지 않습니다.
function importId(parts: string[]) {
  const id = createHash('sha256').update(JSON.stringify(parts)).digest('hex')
  return [id.slice(0, 8), id.slice(8, 12), '8' + id.slice(13, 16), 'a' + id.slice(17, 20), id.slice(20, 32)].join('-')
}

export function planResults(rows: Row[], db: Snapshot) {
  const additions: (Entry & { id: string })[] = []
  const schedules = new Map<string, Meet & { participants: string[] }>()
  const relayKeys = new Set<string>()
  const meets = new Map<string, { title: string; count: number; isNew: boolean }>()
  const seen = new Set<string>()
  let individuals = 0
  for (const [index, row] of rows.entries()) {
    const problem = (reason: string) => ({ error: (index + 2) + '행 · ' + reason })
    const candidates = db.athletes.filter(a => a.name === row.이름 && !a.graduated_year)
    if (candidates.length !== 1) return problem('재학생 명단에 이름이 없거나 동명이인이 있습니다.')
    const athlete = candidates[0]
    if (athlete.grade !== row.학년 || athlete.gender !== (row.성별 === '남' ? 'M' : 'F')) {
      return problem('명단의 학년 또는 성별과 다릅니다.')
    }
    const event = eventOptions.find(e => e.key === normalizeEventName(row.종목))
    const time = parseRecordTime(row.기록)
    if (!event || !time) return problem('종목 또는 경기 시간을 확인하세요.')
    const relay = isRelay(event.key)
    if (relay && /^[남여]/.test(event.key) && event.key[0] !== row.성별) return problem('단체전 종별을 확인하세요.')
    const date = row.기록일
    const key = meetKey(row.대회명, date)
    const matches = db.meets.filter(m => meetKey(m.title, m.date) === key)
    if (matches.length > 1) return problem('같은 이름의 대회가 여러 건입니다.')
    const current = matches[0]
    if (current && (date < current.date || (current.end_date && date > current.end_date))) {
      return problem('기록일이 기존 대회 기간을 벗어납니다.')
    }
    if (!current && !schedules.has(key)) {
      schedules.set(key, { id: importId(['competition', key]), title: row.대회명, date, end_date: null, participants: [] })
    }
    const next = schedules.get(key)
    if (next) {
      const last = [next.end_date ?? next.date, date].sort()[1]
      next.date = [next.date, date].sort()[0]
      next.end_date = last === next.date ? null : last
      if (!next.participants.includes(athlete.id)) next.participants.push(athlete.id)
    }
    const meet = current ?? next!
    const race = [meet.id, date, event.key, row.경기구분]
    const id = importId(['record', athlete.id, ...race])
    if (seen.has(id)) return problem('파일 안에 같은 선수의 동일 경기가 두 번 있습니다.')
    seen.add(id)
    const summary = meets.get(key) ?? { title: meet.title, count: 0, isNew: !current }
    meets.set(key, summary)
    const related = [...db.records, ...additions].filter(r =>
      r.record_date === date && normalizeEventName(r.event_name) === event.key &&
      (!r.match_type || r.match_type === row.경기구분))
    const identical = (r: Entry) => r.schedule_id === meet.id && r.match_type === row.경기구분 &&
      Number(r.record_time) === time && r.rank === row.순위
    const same = related.filter(r => r.athlete_id === athlete.id)
    if (same.length > 1 || (same.length === 1 && !identical(same[0]))) {
      return problem('기존 대회·경기구분·기록·순위와 일치하지 않습니다. 기존 값은 유지됩니다.')
    }
    if (relay) {
      const team = related.filter(r => r.schedule_id === meet.id)
      if (team.some(r => !identical(r))) return problem('같은 단체전의 기록이나 순위가 다릅니다.')
      if (!same.length && team.length >= 4) return problem('단체전 참가자가 4명을 넘습니다.')
    }
    if (same.length) continue
    if (relay) relayKeys.add(JSON.stringify(race))
    else individuals++
    summary.count++
    additions.push({
      id, schedule_id: meet.id, athlete_id: athlete.id, event_name: event.label,
      record_time: time, record_date: date, match_type: row.경기구분, rank: row.순위,
    })
  }
  const newMeets = [...schedules.values()]
  const preview = {
    meets: [...meets.values()], individuals, relays: relayKeys.size,
    count: additions.length, skipped: rows.length - additions.length,
    version: createHash('sha256').update(JSON.stringify([newMeets, additions])).digest('hex'),
  }
  return { newMeets, additions, preview }
}

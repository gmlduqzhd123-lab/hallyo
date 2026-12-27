import { createHash } from 'node:crypto'
import { z } from 'zod'
import type { AthleteSummary, Place, Schedule } from '@/types/database'
import { importId, meetKey } from './competition-keys'
import { planEnd, planStart, splitPlan } from './plan-format'

const line = (max: number) => z.string().trim().max(max).regex(/^[^\r\n]*$/).refine(s => !s.includes(planStart) && !s.includes(planEnd))
const required = (max: number) => line(max).refine(Boolean)
const key = required(20)
const planRow = z.object({
  계획번호: key, 대회명: required(150), 참가시작일: z.iso.date(), 참가종료일: z.iso.date(),
  경기장: required(150), 선수수: z.coerce.number().int().min(1).max(200),
  인솔수: z.coerce.number().int().min(0).max(100), 인솔구성: line(200),
  교통: line(300), 출발: line(300), 귀가: line(300), 참고: line(500),
  식사: z.string().trim().max(2000).refine(s => !s.includes(planStart) && !s.includes(planEnd)),
})
const facility = z.object({
  계획번호: key, 구분: z.enum(['숙소', '식당']), 상호: required(100), 주소: required(200),
  연락처: line(24).refine(s => !s || (/^[0-9 -]+$/.test(s) && /^\d{8,12}$/.test(s.replace(/\D/g, '')))),
})
export const planSchema = z.object({
  참가계획: z.array(planRow).min(1).max(30),
  참가선수: z.array(z.object({
    계획번호: key, 이름: required(40), 학년: z.coerce.number().int().min(1).max(6), 성별: z.enum(['남', '여']),
  })).min(1).max(500),
  시설: z.array(facility).max(200),
})
type Plan = z.infer<typeof planRow>
type Editable = Pick<Schedule, 'location' | 'description' | 'participants' | 'accommodations' | 'restaurants'>
type Meet = Pick<Schedule, 'id' | 'title' | 'date' | 'end_date'> & Editable
type Change = { current: Meet; patch: Partial<Editable> } | { insert: Meet }
type Summary = {
  title: string; status: '신규' | '보완' | '유지'; athletes: number; staff: number
  missing: number[]; hotels: number; restaurants: number; warnings: string[]
}

function formatPlan(p: Plan) {
  const rows = [
    planStart,
    '인원 선수 ' + p.선수수 + '명 · 인솔 ' + p.인솔수 + '명 · 총 ' + (p.선수수 + p.인솔수) + '명',
    '기간 ' + p.참가시작일 + ' ~ ' + p.참가종료일,
    '경기장 ' + p.경기장,
    p.인솔구성 && '인솔 ' + p.인솔구성,
    p.교통 && '교통 ' + p.교통,
    p.출발 && '출발 ' + p.출발,
    p.귀가 && '귀가 ' + p.귀가,
    p.참고 && '참고 ' + p.참고,
    ...p.식사.split(/\r?\n/).filter(Boolean).map(meal => '식사 ' + meal),
    planEnd,
  ]
  return rows.filter(Boolean).join('\n')
}

const compact = (s: string) => s.replace(/\s/g, '')
function mergeFacilities(current: Place[] | null, rows: z.infer<typeof facility>[], warnings: string[]) {
  const next = [...(current ?? [])]
  let changed = false
  for (const row of rows) {
    const name = compact(row.상호)
    const matches = next.filter(p => compact(p.name) === name)
    const place = matches[0]
    if (!place) {
      next.push({ id: importId([row.구분, name]), name: row.상호, address: row.주소, contact: row.연락처 })
      changed = true
    } else if (matches.length > 1 || (place.address && compact(place.address) !== compact(row.주소)) ||
      (row.연락처 && place.contact && place.contact.replace(/\D/g, '') !== row.연락처.replace(/\D/g, ''))) {
      warnings.push(row.구분 + ' ‘' + row.상호 + '’의 기존 주소와 연락처를 유지합니다.')
    } else if (!place.address || (!place.contact && row.연락처)) {
      next[next.indexOf(place)] = { ...place, address: place.address || row.주소, contact: place.contact || row.연락처 }
      changed = true
    }
  }
  return changed ? next : undefined
}

export function preparePlans(data: z.infer<typeof planSchema>, db: { athletes: AthleteSummary[]; meets: Meet[] }) {
  const ids = new Set(data.참가계획.map(p => p.계획번호))
  if (ids.size !== data.참가계획.length) return { error: '참가계획 시트에 중복된 계획번호가 있습니다.' }
  if ([...data.참가선수, ...data.시설].some(row => !ids.has(row.계획번호))) {
    return { error: '명단이나 시설의 계획번호가 참가계획 시트에 없습니다.' }
  }
  const seen = new Set<string>()
  const changes: Change[] = []
  const meetings: Summary[] = []
  for (const p of data.참가계획) {
    const problem = (s: string) => ({ error: '계획번호 ' + p.계획번호 + ' · ' + s })
    if (p.참가시작일 > p.참가종료일) return problem('참가 기간을 확인하세요.')
    const key = meetKey(p.대회명, p.참가시작일)
    if (seen.has(key)) return problem('같은 대회가 두 번 있습니다.')
    seen.add(key)
    const matches = db.meets.filter(m => meetKey(m.title, m.date) === key)
    const current = matches[0]
    if (matches.length > 1 || (current && (p.참가종료일 < current.date || p.참가시작일 > (current.end_date ?? current.date)))) {
      return problem('기존 대회 이름과 기간을 확인하세요. 자동으로 연결할 수 없습니다.')
    }
    const roster = data.참가선수.map((row, i) => ({ ...row, index: i + 2 })).filter(row => row.계획번호 === p.계획번호)
    if (roster.length !== p.선수수) return problem('선수 수가 참가선수 시트의 인원과 다릅니다.')
    const linked: string[] = []
    const missing: number[] = []
    const names = new Set<string>()
    for (const r of roster) {
      if (names.has(r.이름)) return problem('참가선수 시트에 같은 이름이 중복됩니다.')
      names.add(r.이름)
      const found = db.athletes.filter(a => a.name === r.이름 && !a.graduated_year)
      if (!found.length) {
        missing.push(r.index)
      } else if (found.length !== 1 || found[0].grade !== r.학년 || found[0].gender !== (r.성별 === '남' ? 'M' : 'F')) {
        return problem('참가선수 ' + r.index + '행의 동명이인, 학년 또는 성별을 확인하세요.')
      } else {
        linked.push(found[0].id)
      }
    }

    const patch: Partial<Editable> = {}
    const warnings: string[] = []
    const previous = current?.participants ?? []
    const added = linked.filter(id => !previous.includes(id))
    if (added.length) patch.participants = previous.concat(added)
    if (previous.some(id => !linked.includes(id))) warnings.push('계획서에 없는 기존 참여 선수도 유지합니다.')
    if (!current?.location?.trim()) patch.location = p.경기장
    if (current && (current.date !== p.참가시작일 || (current.end_date ?? current.date) !== p.참가종료일)) {
      warnings.push('대회 날짜를 유지하고 학교 참가 기간을 따로 표시합니다.')
    }
    const block = formatPlan(p)
    const before = current?.description ?? ''
    if (!before.includes(planStart) && !before.includes(planEnd)) {
      patch.description = [before, block].filter(Boolean).join('\n\n')
    } else if (splitPlan(before).block !== block) {
      warnings.push('이미 등록한 참가계획 내용은 유지합니다. 변경 사항은 대회 정보 수정에서 확인하세요.')
    }
    const places = data.시설.filter(r => r.계획번호 === p.계획번호)
    if (new Set(places.map(r => r.구분 + compact(r.상호))).size !== places.length) return problem('시설 시트에 같은 업체가 두 번 있습니다.')
    const hotels = places.filter(r => r.구분 === '숙소')
    const restaurants = places.filter(r => r.구분 === '식당')
    const lodging = mergeFacilities(current?.accommodations ?? null, hotels, warnings)
    const dining = mergeFacilities(current?.restaurants ?? null, restaurants, warnings)
    if (lodging) patch.accommodations = lodging
    if (dining) patch.restaurants = dining

    const status = !current ? '신규' : Object.keys(patch).length ? '보완' : '유지'
    if (!current) {
      changes.push({ insert: {
        id: importId(['competition', key]), title: p.대회명, date: p.참가시작일, end_date: p.참가종료일,
        description: block, location: p.경기장, participants: linked, accommodations: lodging ?? [], restaurants: dining ?? [],
      } })
    } else if (status === '보완') {
      changes.push({ current, patch })
    }
    meetings.push({
      title: p.대회명, status, athletes: p.선수수, staff: p.인솔수, missing,
      hotels: hotels.length, restaurants: restaurants.length, warnings,
    })
  }
  const version = createHash('sha256').update(JSON.stringify([data, changes, meetings])).digest('hex')
  return { changes, preview: { version, meetings, count: changes.length } }
}

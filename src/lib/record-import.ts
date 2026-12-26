import type { SwimRecord } from '@/types/database'

// 기록 한꺼번에 입력·엑셀 업로드에서 쓰는 변환 도우미

// '자유형 50m', '자유형50M' → '자유형50M' (DB 에 저장하는 종목 이름 형식)
export function normalizeEventName(value: unknown): string {
  return String(value ?? '').replace(/\s+/g, '').replace(/m$/i, 'M')
}

// 기록 칸 → 초. '25.43', '1:02.09', 25.43(숫자) 를 받습니다.
// 엑셀이 '1:02.09' 를 시간 형식(하루의 비율, 1보다 작은 숫자)으로 바꿔 둔 경우도 초로 되돌립니다.
// 알아볼 수 없으면 null.
export function parseRecordTime(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) return null
    const seconds = value < 1 ? value * 86400 : value
    return Math.round(seconds * 100) / 100
  }
  const text = String(value).trim()
  if (!text) return null
  let seconds: number
  if (text.includes(':')) {
    const [m, s] = text.split(':')
    seconds = Number(m) * 60 + Number(s)
  } else {
    seconds = Number(text)
  }
  if (!Number.isFinite(seconds) || seconds <= 0) return null
  return Math.round(seconds * 100) / 100
}

// 날짜 칸 → 'YYYY-MM-DD'. 엑셀 날짜 숫자, '2026.5.3', '2026-05-03' 를 받습니다. 모르면 ''.
export function parseDateCell(value: unknown): string {
  if (value === null || value === undefined || value === '') return ''
  if (typeof value === 'number') {
    const date = new Date(Math.round((value - 25569) * 86400 * 1000))
    return Number.isNaN(date.getTime()) ? '' : date.toISOString().split('T')[0]
  }
  const nums = String(value).match(/\d+/g)
  if (!nums || nums.length < 3 || nums[0].length !== 4) return ''
  const [y, m, d] = nums
  if (Number(m) < 1 || Number(m) > 12 || Number(d) < 1 || Number(d) > 31) return ''
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
}

// 선수 화면과 대회 화면의 종목 키를 같은 형식으로 유지합니다.
export const individualEvents = [
  '자유형 50M', '자유형 100M', '자유형 200M', '자유형 400M',
  '배영 50M', '배영 100M', '평영 50M', '평영 100M',
  '접영 50M', '접영 100M', '개인혼영 200M',
]
export const relayEvents = ['200M', '400M'].flatMap(distance => [
  ...['여자초등부', '남자초등부', '여자유년부', '남자유년부'].flatMap(division => [
    division + ' 계영 ' + distance, division + ' 혼계영 ' + distance,
  ]),
  '혼성혼계영 ' + distance,
])

export const eventOptions = [...individualEvents, ...relayEvents].map(label => ({
  key: normalizeEventName(label), label,
}))

export function isRelay(event: string) {
  return normalizeEventName(event).includes('계영')
}

// 선수별로 연결된 팀 기록은 대회 결과에서 한 경기로 표시합니다.
export function groupRaceResults(records: SwimRecord[]) {
  const races = new Map<string, { record: SwimRecord; members: SwimRecord[] }>()
  for (const record of records) {
    const event = normalizeEventName(record.event_name)
    const key = isRelay(event) ? JSON.stringify([
      record.schedule_id, record.record_date, event, record.match_type, record.record_time, record.rank,
    ]) : record.id
    const race = races.get(key) ?? { record, members: [] }
    race.members.push(record)
    races.set(key, race)
  }
  return [...races.values()]
}

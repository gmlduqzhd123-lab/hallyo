import { groupRaceResults } from '../record-import'
import type { SwimRecord } from '@/types/database'
import { awards, summarize } from '../awards'

type Result = {
  month: number
  name: string
  pattern: RegExp
  medals?: [number, number, number]
  detail: string
  planned?: number
  actual?: number
  prizeWinners?: number
  record?: string
  pending?: boolean
}

// 활동 기록 6~8쪽. 지도사례 보고서의 메달만 medals로 집계한다.
export const season: Result[] = [
  { month: 3, name: '제16회 김천 전국수영대회', pattern: /제16회김천전국수영/, detail: '예선 기록 확인 · 결승 결과 미확인' },
  { month: 4, name: '제55회 전국소년체전 도대표 선발전', planned: 17, pattern: /(?:제55회|^)전국소년체(육대회|전).*선발/, detail: '도대표 10명 선발' },
  { month: 4, name: '목포시 회장배 수영대회', pattern: /목포시(체육)?회장배/, medals: [4, 1, 1], pending: true, detail: '개인별 경기 결과 확인 필요' },
  { month: 4, name: '제98회 동아수영대회', planned: 10, pattern: /제98회동아수영/, medals: [2, 0, 0], detail: '여자초등부 자유형 두 종목 우승' },
  { month: 5, name: '제55회 전국소년체육대회', planned: 10, pattern: /제55회전국소년체(육대회|전)(?!.*선발)/, medals: [0, 1, 1], detail: '본선 개인전 은 1 · 동 1' },
  { month: 5, name: '전라남도지사배 생활체육수영대회', pattern: /전(라)?남도지사배.*수영/, medals: [4, 6, 1], pending: true, detail: '개인별 경기 결과 확인 필요' },
  { month: 6, name: '제5회 광주 전국수영선수권대회', pattern: /제5회광주전국수영/, medals: [0, 2, 0], detail: '은메달 2개' },
  { month: 7, name: '제33회 교육감기 시·군대항 수영대회', planned: 22, pattern: /제33회.*교육감기.*수영/, medals: [20, 10, 7], actual: 21, detail: '계획 22명 · 실제 출전 21명 · 최우수선수상. 학교 개인전 33건과 여수 대표 단체전 4건이 메달에 포함됩니다.' },
  { month: 9, name: '제75회 회장배 전국수영대회', planned: 9, pattern: /제75회회장배전국수영/, medals: [3, 1, 0], actual: 9, prizeWinners: 5, record: '여자초등부 계영 400m 04:18.37', detail: '여자초등부 종합 3위 · 출전 9명 중 5명 입상' },
  { month: 10, name: '제51회 학생종합체육대회', planned: 20, pattern: /제51회.*학생종합체육대회/, detail: '학교 명의 수상 26건 · 1위 16건, 2위 4건, 3위 6건' },
  { month: 11, name: '제11회 광양만배 유소년 전국수영대회', pattern: /제11회광양만배/, detail: '여자초등부 계영 200m 01:57.82 우승 · 개인전 결승 1위 2건, 2위 1건 확인' },
  { month: 12, name: '2026 MBC배 전국수영대회', pattern: /MBC배전국수영/i, detail: '예선 기록 확인 · 결승 결과 미확인' },
]

export const planned2026 = season.reduce((n, s) => n + (s.planned ?? 0), 0)
export const school2026 = summarize(awards.filter(a => a.year === 2026))
export const reportMedals = season.reduce((sum, row) => sum.map((n, i) => n + (row.medals?.[i] ?? 0)), [0, 0, 0])
export function findResult(meet: { date: string; title: string }) {
  if (!meet.date.startsWith('2026-')) return
  return season.find(s => s.month === Number(meet.date.slice(5, 7)) && s.pattern.test(meet.title.replace(/\s/g, '')))
}

export function podium(records: SwimRecord[]) {
  const finals = groupRaceResults(records.filter(r => !!r.schedule_id && r.match_type === '결승' && [1, 2, 3].includes(r.rank ?? 0)))
  return {
    winners: new Set(finals.flatMap(r => r.members.map(m => m.athlete_id))).size,
    places: [1, 2, 3].map(n => finals.filter(f => f.record.rank === n).length),
  }
}

export function schoolYear(date: string) {
  return Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) < 3 ? 1 : 0)
}

export function todayKorea() {
  return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10)
}

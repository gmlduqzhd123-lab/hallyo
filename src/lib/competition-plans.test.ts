import { describe, expect, it } from 'vitest'
import { planSchema, preparePlans } from './competition-plans'
import { competitionPeriod, splitPlan } from './plan-format'
import { importId, meetKey } from './competition-keys'

const plan = {
  계획번호: '1', 대회명: '지역 수영대회', 참가시작일: '2026-09-02', 참가종료일: '2026-09-08',
  경기장: '예시수영장', 선수수: 2, 인솔수: 1, 인솔구성: '지도자 1명',
  교통: '기차', 출발: '9/2 09:00', 귀가: '9/8 19:00', 참고: '사전 훈련 포함',
  식사: '9/2  중식 12:00~13:00\n9/3  조식 07:00~08:00',
}
const roster = [
  { 계획번호: '1', 이름: '가상선수A', 학년: 4, 성별: '여' },
  { 계획번호: '1', 이름: '가상선수B', 학년: 3, 성별: '남' },
]
const hotel = { 계획번호: '1', 구분: '숙소', 상호: '예시 호텔', 주소: '예시로 1', 연락처: '000-0000-0000' }
const book = planSchema.parse({ 참가계획: [plan], 참가선수: roster, 시설: [hotel] })
const athletes = [{ id: 'a', name: '가상선수A', grade: 4, gender: 'F' as const }]
const meet = {
  id: 'existing', date: '2026-09-03', end_date: '2026-09-07', title: '지역수영대회 (경영)',
  participants: ['former'], accommodations: [{ id: 'p', name: '예시호텔', address: hotel.주소, link: 'https://example.org' }],
  restaurants: null, description: '직접 작성한 비고', location: '기존 경기장',
}

describe('대회 참가계획 가져오기', () => {
  it('경기 기간에서 반복되는 연월만 생략한다', () => {
    expect(competitionPeriod('2026-09-03', '2026-09-07')).toBe('2026년 9월 3일 ~ 7일')
    expect(competitionPeriod('2026-09-30', '2026-10-01')).toBe('2026년 9월 30일 ~ 10월 1일')
    expect(competitionPeriod('2026-12-31', '2027-01-01')).toBe('2026년 12월 31일 ~ 2027년 1월 1일')
  })

  it('기존 기간·비고·명단·시설 링크를 유지하고 빈 연락처만 채운다', () => {
    const result = preparePlans(book, { athletes, meets: [meet] })
    if ('error' in result) throw Error(result.error)
    const change = result.changes[0]
    if (!('patch' in change)) throw Error('기존 대회여야 함')
    expect(change.patch).toEqual({
      participants: ['former', 'a'],
      accommodations: [{ ...meet.accommodations[0], contact: hotel.연락처 }],
      description: expect.stringContaining('선수 2명 · 인솔 1명 · 총 3명'),
    })
    const merged = { ...meet, ...change.patch }
    const { notes, rows } = splitPlan(merged.description)
    expect(notes).toBe(meet.description)
    expect(rows.find(r => r.key === '기간')?.value).toBe('2026-09-02 ~ 2026-09-08')
    expect(rows.filter(r => r.key === '식사').map(r => r.value)).toEqual(plan.식사.split('\n'))
    expect(result.preview.meetings[0].missing).toEqual([3])
    expect(JSON.stringify(result.preview)).not.toContain(roster[1].이름)
    expect(merged.description).not.toContain(hotel.연락처)
    expect(preparePlans(book, { athletes, meets: [merged] })).toMatchObject({ changes: [] })
  })

  it('선발전과 본대회를 구분하고 재시도 시 대회와 시설이 중복되지 않는다', () => {
    const result = preparePlans(book, { athletes, meets: [{ ...meet, title: plan.대회명 + ' 선발전' }] })
    if ('error' in result) throw Error(result.error)
    const change = result.changes[0]
    if (!('insert' in change)) throw Error('새 대회여야 함')
    const added = change.insert
    expect(added.id).toBe(importId(['competition', meetKey(plan.대회명, plan.참가시작일)]))
    expect(added.participants).toEqual(['a'])
    expect(added.restaurants).toEqual([])
    expect(preparePlans(book, { athletes, meets: [added] })).toMatchObject({ changes: [] })
    const edit = { ...book, 참가계획: [{ ...plan, 귀가: '수정' }] }
    const replay = preparePlans(edit, { athletes, meets: [added] })
    expect(replay).toMatchObject({ changes: [], preview: { meetings: [{ warnings: [expect.stringContaining('참가계획 내용은 유지')] }] } })
  })

  it('동명이인, 학년 불일치, 중복, 잘못 연결된 시설, 대회 기간 충돌을 거부한다', () => {
    const db = { athletes, meets: [meet] }
    const bad = [
      preparePlans(book, { ...db, athletes: athletes.concat(athletes) }),
      preparePlans(book, { ...db, athletes: [{ ...athletes[0], grade: 3 }] }),
      preparePlans(book, { ...db, meets: [meet, meet] }),
      preparePlans(book, { ...db, meets: [{ ...meet, date: '2026-10-01', end_date: null }] }),
      preparePlans({ ...book, 시설: [{ ...book.시설[0], 계획번호: '2' }] }, db),
      preparePlans({ ...book, 참가선수: book.참가선수.slice(0, 1) }, db),
      preparePlans({ ...book, 참가선수: [book.참가선수[0], book.참가선수[0]] }, db),
      preparePlans({ ...book, 참가계획: [plan, plan] }, db),
    ]
    for (const r of bad) expect(r).toHaveProperty('error')
    expect(planSchema.safeParse({ ...book, 시설: [{ ...hotel, 연락처: 'https://example.org' }] }).success).toBe(false)
  })

  it('기존 연락처를 덮어쓰지 않고 비고가 변경되면 대조 버전이 달라진다', () => {
    const db = { athletes, meets: [{ ...meet, accommodations: [{ ...meet.accommodations[0], contact: '000-1111-2222' }] }] }
    const result = preparePlans(book, db)
    if ('error' in result) throw Error(result.error)
    expect(result.changes[0]).not.toHaveProperty('patch.accommodations')
    expect(result.preview.meetings[0].warnings.join(' ')).toContain('기존 주소와 연락처')
    const next = preparePlans(book, { athletes, meets: [{ ...db.meets[0], description: '편집한 비고' }] })
    if ('error' in next) throw Error(next.error)
    expect(result.preview.version).not.toBe(next.preview.version)
  })
})

import { describe, expect, it } from 'vitest'
import { planResults, resultsSchema } from './competition-results'
import { groupRaceResults } from './record-import'
import type { SwimRecord } from '@/types/database'

const row = {
  대회명: '제1회 테스트대회(경영)', 기록일: '2026-05-04', 성별: '여' as const, 학년: 5,
  이름: '선수A', 종목: '자유형 100m', 경기구분: '예선' as const, 기록: '01:02.09', 순위: 3,
}
const db = {
  meets: [{ id: 'meet', title: '제1회 테스트 대회', date: '2026-05-03', end_date: '2026-05-05' }],
  athletes: ['A', 'B', 'C', 'D', 'E'].map(id => ({ id, name: '선수' + id, gender: 'F' as const, grade: 5 })),
  records: [{ athlete_id: 'A', schedule_id: 'meet', event_name: '자유형100M', record_time: 62.09,
    record_date: row.기록일, match_type: '예선', rank: 3 }],
}

function success(...args: Parameters<typeof planResults>) {
  const result = planResults(...args)
  if ('error' in result) throw Error(result.error)
  return result
}

function problem(...args: Parameters<typeof planResults>) {
  const result = planResults(...args)
  if (!('error' in result)) throw Error('잘못된 자료가 통과했습니다.')
  return result.error
}

describe('대회 결과 엑셀', () => {
  it('표기만 다른 기존 예선을 건너뛰고 같은 날 결승을 구별한다', () => {
    const plan = success([row, { ...row, 경기구분: '결승', 기록: '00:59.50' }], db)
    expect(plan.preview).toMatchObject({ count: 1, skipped: 1, individuals: 1 })
    expect(plan.additions[0]).toMatchObject({ schedule_id: 'meet', match_type: '결승', record_time: 59.5 })
    expect(plan.newMeets).toEqual([])
  })

  it('시간이나 순위가 다르거나 파일 안에서 중복되면 중단한다', () => {
    expect(problem([{ ...row, 순위: 4 }], db)).toContain('기존')
    expect(problem([{ ...row, 기록: '01:02.10' }], db)).toContain('기존')
    expect(problem([row, row], db)).toContain('두 번')
  })

  it('선발전과 본선은 구분하고 신규 대회는 수록된 날짜 범위로 한 번만 만든다', () => {
    const entry = { ...row, 대회명: '제1회 테스트 대회 선발전', 종목: '개인혼영 200M' }
    const file = [entry, { ...entry, 이름: '선수B', 기록일: '2026-05-01', 종목: '배영100M' },
      { ...entry, 기록일: '2026-05-02', 종목: '자유형400M' }]
    const plan = success(file, db)
    expect(plan.newMeets).toMatchObject([{ date: '2026-05-01', end_date: '2026-05-04', participants: ['A', 'B'] }])
    expect(success(file, db).preview.version).toBe(plan.preview.version)
    const again = success(file, { ...db, meets: plan.newMeets, records: plan.additions })
    expect(again.preview).toMatchObject({ count: 0, skipped: 3 })
    expect(again.newMeets).toEqual([])
  })

  it('동명이인, 명단 불일치, 대회 기간 밖의 경기를 임의로 연결하지 않는다', () => {
    expect(problem([row], { ...db, athletes: [...db.athletes, db.athletes[0]] })).toContain('동명이인')
    expect(problem([{ ...row, 성별: '남' }], db)).toContain('성별')
    expect(problem([{ ...row, 학년: 6 }], db)).toContain('학년')
    expect(problem([{ ...row, 기록일: '2026-05-06' }], db)).toContain('기간')
  })

  it('빈 결과와 유효하지 않은 시간·날짜는 허용하지 않는다', () => {
    for (const patch of [{ 기록: '' }, { 기록: '1:60.01' }, { 기록일: '2026-02-29' }, { 순위: '' }]) {
      expect(resultsSchema.safeParse([{ ...row, ...patch }]).success).toBe(false)
    }
    expect(problem([{ ...row, 기록: '00:00.00' }], db)).toBeTruthy()
  })

  it('팀 기록은 종별로 한 경기로 묶고 확인된 선수에게만 연결한다', () => {
    const relay = db.athletes.map(a => ({ ...row, 이름: a.name, 종목: '여자초등부 계영 400M' }))
    const mixed = { ...relay[0], 종목: '혼성혼계영 200M' }
    const plan = success([...relay.slice(0, 3), mixed], db)
    expect(plan.preview).toMatchObject({ relays: 2, count: 4, individuals: 0 })
    const races = groupRaceResults(plan.additions as SwimRecord[])
    expect(races.map(r => r.members.length)).toEqual([3, 1])
    expect(problem(relay, db)).toContain('4명')
    expect(problem([relay[0], { ...relay[1], 순위: 1 }], db)).toContain('단체전')
  })
})

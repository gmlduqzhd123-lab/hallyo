import { describe, expect, it } from 'vitest'
import meets from '@/data/awards.json'
import { awards, groupAwards, noFilters, selectAwards, summarize, years } from './awards'
import { bestFinals, isAwardStaff, type AwardDetail } from './award-roster'

describe('수상 명세 2026.12.22 판', () => {
  it('공개 집계는 개인을 식별하는 필드 없이 명세와 일치한다', () => {
    for (const meet of meets) {
      expect(Object.keys(meet).sort()).toEqual(['events', 'meet', 'scope', 'stage', 'year'])
      for (const result of meet.events) expect(Object.keys(result).sort()).toEqual(['counts', 'event'])
    }
    expect(summarize(awards)).toEqual({ total: 470, meets: 36, team: 37, individual: 432, counts: [279, 102, 88, 1] })
    expect(years).toHaveLength(13)
    expect(years).not.toContain('2019')
    expect(years).not.toContain('2020')
    expect(groupAwards(awards, '연도별').map(g => g.total)).toEqual([62, 90, 84, 83, 57, 25, 3, 1, 14, 11, 19, 13, 8])
    expect(groupAwards(awards, '종목별').map(g => g.total)).toEqual([150, 117, 89, 52, 24, 19, 18, 1])
  })

  it('전국 본선과 지역 선발전을 구분한다', () => {
    const totals = (scope: string) => summarize(selectAwards(awards, { ...noFilters, scope }))
    expect(totals('본선')).toMatchObject({ total: 17, meets: 7, counts: [1, 10, 6, 0] })
    expect(totals('선발전')).toMatchObject({ total: 13, meets: 1 })
    expect(totals('전국')).toMatchObject({ total: 75, meets: 20 })
    expect(totals('지역')).toMatchObject({ total: 395, meets: 16 })
  })

  it('대회명 공백과 복수 조건, 거리, 특별상, 빈 결과를 처리한다', () => {
    const relay = { ...noFilters, year: '2025', search: '교육 감기', kind: '단체전' }
    expect(selectAwards(awards, relay)).toHaveLength(4)
    expect(selectAwards(awards, { ...relay, distance: '50m' })).toHaveLength(0)
    expect(selectAwards(awards, { ...relay, distance: '200m', stroke: '혼계영', prize: '1위' })).toHaveLength(1)
    expect(selectAwards(awards, { ...noFilters, prize: '최우수선수' })).toHaveLength(1)
  })

  it('승인된 직원 역할만 허용한다', () => {
    expect(['admin', 'developer', 'coach', 'parents', 'athlete', 'guest', undefined, null].filter(isAwardStaff))
      .toEqual(['admin', 'developer', 'coach'])
  })

  it('개인전 결승 기록만 비교하고 계영이나 빈 기록을 섞지 않는다', () => {
    const row: AwardDetail = {
      ...awards[0], code: '2014-001', event: '접영 50m', division: '초등부', members: ['가상 선수'],
      final_cs: 3052, race_date: '2014-05-26', source_page: 6,
    }
    const faster = { ...row, code: '2016-002', final_cs: 2823, race_date: '2016-05-30' }
    expect(bestFinals([faster, row, { ...row, event: '계영 200m' }, { ...row, final_cs: null }]))
      .toEqual([{ best: faster, first: row, count: 2 }])
  })
})

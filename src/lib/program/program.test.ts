import { describe, expect, it } from 'vitest'
import type { SwimRecord } from '@/types/database'
import { findResult, planned2026, podium, reportMedals, school2026, schoolYear, season } from './season'
import { blankEntry, compareTimes, entrySchema, suggestRace, validReferences, yearMetrics, type Session } from './journal'
import { defaultWeek, trainingDates, weeklySchema } from './week'
import { lockEntries, unlockEntries } from './vault'

const athlete = crypto.randomUUID()
const meet: Session = {
  id: crypto.randomUUID(), date: '2026-07-18', type: 'competition', end_date: null, location: null,
  title: '제33회 전라남도교육감기 시·군대항 수영대회', participants: [athlete],
  description: '[학교 참가계획]\n인원 선수 22명 · 인솔 2명\n[/학교 참가계획]',
}
const race = (props: Partial<SwimRecord> = {}): SwimRecord => ({
  id: crypto.randomUUID(), athlete_id: athlete, event_name: '접영 50M', record_time: 31.18, record_date: meet.date,
  schedule_id: meet.id, rank: 1, match_type: '결승', created_at: '', ...props,
})

describe('연간 성과와 참가계획', () => {
  it('학교 수상과 지도사례 보고서를 각각 집계한다', () => {
    expect(school2026).toMatchObject({ total: 62, individual: 57, team: 4, meets: 3 })
    expect(school2026.counts[3]).toBe(1)
    expect(reportMedals).toEqual([33, 21, 10])
    expect(planned2026).toBe(88)
    expect(season).toHaveLength(12)
    expect(season.filter(s => s.pending)).toHaveLength(2)
    for (const s of season) {
      const date = '2026-' + String(s.month).padStart(2, '0') + '-01'
      expect(findResult({ title: s.name, date })).toBe(s)
    }
    expect(findResult({ ...meet, date: '2025-07-18' })).toBeUndefined()
    expect(findResult({ ...meet, date: '2026-05-01' })).toBeUndefined()
    expect(findResult({ date: '2026-05-01', title: '제55회 전국소년체전 선발전' })).toBeUndefined()
  })
  it('경기마다 계영은 한 번 세고 예선은 제외한다', () => {
    const team = [athlete, ...Array.from({ length: 3 }, () => crypto.randomUUID())]
      .map(id => race({ event_name: '계영 400M', athlete_id: id }))
    expect(podium([...team, race({ rank: 2 }), race({ match_type: '예선' }), race({ schedule_id: null })]))
      .toEqual({ winners: 4, places: [1, 1, 0] })
  })
  it('예정·실제 출전·입상 인원을 구분하며 삭제된 선수를 명단에서 제외한다', () => {
    const row = blankEntry('meet', meet.date, '', meet)
    expect(row.values).toMatchObject({ planned: '22', actual: '21', winners: '' })
    expect(row.marks[athlete].status).toBe('예정')
    expect(entrySchema.safeParse(row).success).toBe(true)
    const refs = { schedules: [meet], records: [], athletes: [] }
    expect(validReferences(row, refs)).toBe(false)
    expect(blankEntry('meet', meet.date, '', meet, refs).marks).toEqual({})
    row.values.winners = '22'
    expect(entrySchema.safeParse(row).success).toBe(false)
    row.values.winners = row.values.actual = '0'
    row.marks[athlete].status = '출전'
    expect(entrySchema.safeParse(row).success).toBe(false)
  })
})

describe('개인 지도와 훈련', () => {
  it('선택한 대회 이전의 같은 선수·종목·경기 구분만 비교한다', () => {
    const first = race({ event_name: '접영50m', schedule_id: crypto.randomUUID(), record_date: '2026-03-21', record_time: 31.43 })
    const current = race()
    const records = [race({ record_date: '2026-09-19', schedule_id: null }), race({ match_type: '예선' }),
      race({ athlete_id: crypto.randomUUID() }), race({ event_name: '계영 200M' }), first, current]
    const row = suggestRace(blankEntry('step', meet.date, athlete, meet), records)
    expect(row.values).toMatchObject({ event: '접영 50M', round: '결승' })
    expect(compareTimes(records, athlete, row.values.event, row.values.round, meet.id))
      .toEqual({ last: current, previous: first, delta: 0.25 })
    expect(compareTimes(records, athlete, row.values.event, '예선').delta).toBeNull()
    expect(compareTimes(records, athlete, '계영 200M', '결승').last).toBeUndefined()
  })
  it('개별 과제, 점검일과 신청자 반 편성, 안전교육 참여 인원을 검증한다', () => {
    const step = blankEntry('step', meet.date)
    step.values.target = '턴'
    expect(entrySchema.safeParse(step).success).toBe(false)
    step.athlete = athlete
    step.values.next = '2026-07-17'
    expect(entrySchema.safeParse(step).success).toBe(false)
    step.values.next = '2026-07-19'
    expect(entrySchema.safeParse(step).success).toBe(true)
    const recruit = blankEntry('recruit', meet.date)
    Object.assign(recruit.values, { name: '지원자', status: '입부' })
    expect(entrySchema.safeParse(recruit).success).toBe(false)
    recruit.values.group = '기초반'
    expect(entrySchema.safeParse(recruit).success).toBe(true)
    const safety = blankEntry('safety', meet.date)
    safety.values.count = '0'
    safety.marks[athlete] = { status: '이수', note: '' }
    expect(entrySchema.safeParse(safety).success).toBe(false)
    safety.values.count = '1'
    expect(entrySchema.safeParse(safety).success).toBe(true)
  })
  it('다음 월요일부터 반복하며 비활성 요일·주말·잘못된 주 수를 제외한다', () => {
    const plan = { ...defaultWeek('2026-12-27'), weeks: 2 }
    expect(weeklySchema.safeParse(plan).success).toBe(true)
    const dates = trainingDates(plan)
    expect(dates).toHaveLength(10)
    expect(dates[0].date).toBe('2026-12-28')
    expect(dates[9].date).toBe('2027-01-08')
    plan.days[0].active = false
    expect(trainingDates(plan)).toHaveLength(8)
    expect(weeklySchema.safeParse({ ...plan, weeks: 9 }).success).toBe(false)
    expect(weeklySchema.safeParse({ ...plan, monday: '2026-12-29' }).success).toBe(false)
  })
  it('3월부터 다음 해 2월까지 실시한 훈련과 교사가 확인한 학습을 센다', () => {
    expect(schoolYear('2027-02-28')).toBe(2026)
    expect(schoolYear('2027-03-01')).toBe(2027)
    const practice = blankEntry('training', '2027-02-26')
    Object.assign(practice.values, { status: '실시', minutes: '90', distance: '1500' })
    practice.marks[athlete] = { status: '출석', note: '' }
    practice.marks[crypto.randomUUID()] = { status: '결석', note: '' }
    const study = blankEntry('study', '2026-03-01', athlete)
    Object.assign(study.values, { status: '이수', teacher: '1', subject: '국어', missed: '2', hours: '3' })
    const plan = blankEntry('training', '2026-09-07')
    expect(yearMetrics([practice, study, plan, { ...practice, date: '2027-03-01' }], 2026)).toMatchObject({
      practice: 1, present: 1, marked: 2, minutes: 90, distance: 1500, study: 1, missed: 2, studied: 3, confirmed: 1,
    })
    practice.marks[athlete].status = '이수'
    expect(entrySchema.safeParse(practice).success).toBe(false)
  })
  it('암호화한 백업만 저장하고 원래 암호로 복원한다', async () => {
    const e = blankEntry('safety', meet.date)
    e.values.review = '비공개 연습 자료'
    const raw = await lockEntries([e], 'test-only-1234')
    expect(raw).not.toContain(e.values.review)
    expect(raw).not.toContain(e.id)
    await expect(unlockEntries(raw, 'incorrect-key')).rejects.toThrow()
    await expect(unlockEntries(raw, 'test-only-1234')).resolves.toEqual([e])
  }, 10000)
})

import { describe, it, expect } from 'vitest'
import { newestFirst, joinTime, splitTime, summarizeTimes, timeProblem } from './swim-times'
import { parseTimeInput } from '@/utils/time'

describe('수영 기록 입력', () => {
  it('분과 초, 1/100초를 저장용 초로 바꾼다', () => {
    const time = joinTime(['1', '02', '09'])
    expect(timeProblem(time)).toBe('')
    expect(parseTimeInput(time)).toBe('62.09')
    expect(splitTime(time)).toEqual(['1', '02', '09'])
  })
  it('분과 소수 부분을 생략할 수 있다', () => {
    expect(joinTime(['', '32', ''])).toBe('32')
    expect(timeProblem('32')).toBe('')
    expect(timeProblem('0:00.01')).toBe('')
    expect(joinTime(['', '', ''])).toBe('')
  })
  it.each(['', '0', '1:60.00', '25.5', '-1', '1:', '1:35.222'])('%s 입력을 거절한다', value => {
    expect(timeProblem(value)).toBeTruthy()
  })
  it('같은 날의 결승과 예선을 일관된 순서로 보여 준다', () => {
    const start = { record_date: '2026-01-10', match_type: '예선', record_time: 31 }
    const final = { ...start, match_type: '결승', record_time: 32 }
    const next = { ...start, record_date: '2026-01-11' }
    expect([start, next, final].sort(newestFirst)).toEqual([next, final, start])
  })
  it('개인 최고와 직전 대비 변화를 구분한다', () => {
    expect(summarizeTimes([62.09, 62.51, 60.1]).map(x => x.value)).toEqual(['1:02.09', '1:00.10', '0.42초 단축'])
    expect(summarizeTimes([31])[2].value).toBe('첫 기록')
    expect(summarizeTimes([31, 30])[2].value).toBe('1.00초 증가')
    expect(summarizeTimes([31, 31])[2].value).toBe('동일')
  })
})

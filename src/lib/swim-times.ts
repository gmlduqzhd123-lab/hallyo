import type { SwimRecord } from '@/types/database'
import { formatTimeSeconds } from '@/utils/time'

// 같은 종목의 기록을 최신순으로 받습니다.
export function summarizeTimes(times: number[]) {
  const delta = Math.round(times[0] * 100) - Math.round(times[1] * 100)
  return [
    { label: '최근 기록', value: formatTimeSeconds(times[0]) },
    { label: '개인 최고', value: formatTimeSeconds(Math.min(...times)) },
    { label: '직전 대비', value: times.length < 2 ? '첫 기록' : delta === 0 ? '동일' :
      (Math.abs(delta) / 100).toFixed(2) + (delta < 0 ? '초 단축' : '초 증가') },
  ]
}

export function splitTime(value: string) {
  const [whole, fraction = ''] = value.split('.')
  const [minutes, seconds] = whole.includes(':') ? whole.split(':') : ['', whole]
  return [minutes, seconds, fraction]
}

// 각 칸의 입력 중인 값(앞자리 0 포함)을 그대로 유지합니다.
export function joinTime([minutes, seconds, fraction]: string[]) {
  if (!minutes && !seconds && !fraction) return ''
  return (minutes ? minutes + ':' : '') + seconds + (fraction ? '.' + fraction : '')
}

export function timeProblem(value: string) {
  if (!value) return '기록을 입력하세요.'
  if (!/^(?:\d{1,3}:)?\d{1,2}(?:\.\d{1,2})?$/.test(value)) return '초를 숫자로 입력하세요.'
  const [minutes, seconds, fraction] = splitTime(value)
  if (Number(seconds) >= 60) return '초는 00~59로 입력하세요.'
  if (fraction.length === 1) return '1/100초는 두 자리로 입력하세요.'
  if (!(Number(minutes) || Number(seconds) || Number(fraction))) return '0초보다 긴 기록을 입력하세요.'
  return ''
}

// 같은 날은 결승, 같은 경기 구분은 더 빠른 기록을 먼저 표시합니다.
type Result = Pick<SwimRecord, 'record_date' | 'match_type' | 'record_time'>

export function newestFirst(a: Result, b: Result) {
  return b.record_date.localeCompare(a.record_date)
    || Number(b.match_type === '결승') - Number(a.match_type === '결승')
    || Number(a.record_time) - Number(b.record_time)
}

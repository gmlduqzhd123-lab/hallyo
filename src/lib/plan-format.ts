// 가져오기 대상만 명시합니다. 대조표나 종목 메모는 브라우저 밖으로 보내지 않습니다.
export const planColumns = {
  참가계획: ['계획번호', '대회명', '참가시작일', '참가종료일', '경기장', '선수수', '인솔수', '인솔구성', '교통', '출발', '귀가', '참고', '식사'],
  참가선수: ['계획번호', '이름', '학년', '성별'],
  시설: ['계획번호', '구분', '상호', '주소', '연락처'],
}

export const planStart = '[학교 참가계획]'
export const planEnd = '[/학교 참가계획]'

// 기존 일정 비고 안에 사람이 읽고 수정할 수 있는 형태로 보존합니다.
export function splitPlan(description: string | null) {
  const text = description ?? ''
  const start = text.indexOf(planStart)
  const end = text.indexOf(planEnd)
  if (start < 0 || end < start) return { notes: text, block: '', rows: [] }
  const block = text.slice(start, end + planEnd.length)
  const lines = text.slice(start + planStart.length, end).trim().split(/\r?\n/)
  const rows = lines.map(line => {
    const space = line.indexOf(' ')
    return space > 0 ? { key: line.slice(0, space), value: line.slice(space + 1).trim() } : { key: '', value: line }
  })
  return { notes: text.replace(block, '').trim(), block, rows }
}

export function competitionPeriod(date: string, end: string | null) {
  const [year, month, day] = date.split('-').map(Number)
  const start = year + '년 ' + month + '월 ' + day + '일'
  if (!end || end === date) return start
  const [y, m, d] = end.split('-').map(Number)
  const suffix = (y !== year ? y + '년 ' : '') + (y !== year || m !== month ? m + '월 ' : '') + d + '일'
  return start + ' ~ ' + suffix
}

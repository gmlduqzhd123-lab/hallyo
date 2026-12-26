import meets from '@/data/awards.json'

export const prizes = ['1위', '2위', '3위', '최우수선수']
export const years = [...new Set(meets.map(m => String(m.year)))].reverse()
export const period = '2012~2018년 · 2021~2026년'
export const source = '나명심 코치 지도 및 수상 실적 · 2026. 12. 22. 기준'

export type Award = {
  year: number
  meet: string
  scope: string
  stage: string
  event: string
  prize: string
}

// Public rows are reconstructed from grouped counts. No individual identifier is shipped.
export const awards: Award[] = meets.flatMap(({ events, ...meet }) =>
  events.flatMap(({ event, counts }) =>
    counts.flatMap((count, rank) => Array.from({ length: count }, () => ({ ...meet, event, prize: prizes[rank] })))
  )
)

export const strokeOf = (a: Award) => a.event.split(' ')[0]
export const kindOf = (a: Award) => a.event === '특별상' ? '특별상' : a.event.includes('계영') ? '단체전' : '개인전'
export const isFinal = (a: Award) => a.stage === '본선'
export const strokes = [...new Set(awards.map(strokeOf))]
export const distances = ['50m', '100m', '200m', '400m']
export const noFilters = { year: '', scope: '', kind: '', stroke: '', distance: '', prize: '', search: '' }
export type Filters = typeof noFilters

export function selectAwards<T extends Award>(rows: T[], f: Filters) {
  const q = f.search.replace(/\s/g, '')
  return rows.filter(a =>
    (!f.year || String(a.year) === f.year) &&
    (!f.scope || a.scope === f.scope || a.stage === f.scope) &&
    (!f.kind || kindOf(a) === f.kind) &&
    (!f.stroke || strokeOf(a) === f.stroke) &&
    (!f.distance || a.event.split(' ')[1] === f.distance) &&
    (!f.prize || a.prize === f.prize) &&
    (!q || a.meet.replace(/\s/g, '').includes(q))
  )
}

export function summarize(rows: Award[]) {
  const counts = prizes.map(p => rows.filter(a => a.prize === p).length)
  const team = rows.filter(a => kindOf(a) === '단체전').length
  return {
    total: rows.length, counts, team, individual: rows.length - team - counts[3],
    meets: new Set(rows.map(a => a.year + a.meet)).size,
  }
}

export type Group = '연도별' | '대회별' | '종목별'
export function groupAwards(rows: Award[], by: Group, detailed = false) {
  const grouped = new Map<string, Award[]>()
  for (const row of rows) {
    const year = row.year + '년'
    const label = by === '연도별' ? year : by === '대회별' ? year + ' ' + row.meet :
      detailed ? row.event : strokeOf(row)
    const list = grouped.get(label) ?? []
    list.push(row)
    grouped.set(label, list)
  }
  return [...grouped].map(([label, items]) => ({ label, items, ...summarize(items) }))
    .sort((a, b) => by === '종목별' ? b.total - a.total : b.items[0].year - a.items[0].year)
}

export function scopeLabel(scope: string) {
  return scope === '본선' ? '전국소년체육대회 본선' : scope === '선발전' ? '도대표 선발전' : scope
}

export function filterLabel(filters: Filters) {
  const values = [filters.year && filters.year + '년', scopeLabel(filters.scope), filters.kind, filters.stroke,
    filters.distance, filters.prize, filters.search.trim() && '대회명 ‘' + filters.search.trim() + '’']
  return values.filter(Boolean).join(' · ') || '전체 수록 실적'
}

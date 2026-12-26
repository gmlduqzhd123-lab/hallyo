import { kindOf, type Award } from './awards'

export type AwardDetail = Award & {
  code: string
  division: string
  members: string[]
  race_date: string | null
  final_cs: number | null
  source_page: number
}

export const isAwardStaff = (role?: string | null) =>
  role === 'admin' || role === 'developer' || role === 'coach'

export function bestFinals(rows: AwardDetail[]) {
  const groups = new Map<string, AwardDetail[]>()
  for (const row of rows) {
    if (kindOf(row) !== '개인전' || row.final_cs === null) continue
    const list = groups.get(row.event) ?? []
    list.push(row)
    groups.set(row.event, list)
  }
  return [...groups.values()].map(list => {
    list.sort((a, b) => (a.race_date ?? a.code).localeCompare(b.race_date ?? b.code))
    const best = list.reduce((a, b) => Number(a.final_cs) <= Number(b.final_cs) ? a : b)
    return { best, first: list[0], count: list.length }
  })
}

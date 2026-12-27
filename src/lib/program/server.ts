import { createClient } from '@/utils/supabase/server'
import { isAwardStaff } from '../award-roster'
import { entrySchema, type Entry, type Reference, type Person, type Session } from './journal'
import type { SwimRecord } from '@/types/database'

export const table = 'swim_program_entries'

export async function staffSession() {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) return null
  const { data: profile } = await db.from('users').select('role,status').eq('id', user.id).single()
  if (profile?.status !== 'approved' || !isAwardStaff(profile.role)) return null
  return { db, userId: user.id, role: profile.role }
}
type Db = Awaited<ReturnType<typeof createClient>>

// Supabase의 행 제한을 넘어가는 경우에도 집계에서 누락되지 않게 한다.
async function all<T>(db: Db, name: string, columns: string) {
  const list: T[] = []
  for (;;) {
    const { data, error, count } = await db.from(name).select(columns, { count: 'exact' })
      .eq('is_deleted', false).order('id').range(list.length, list.length + 499)
    if (error) {
      if (name === table && ['42P01', 'PGRST205'].includes(error.code)) return null
      throw new Error('자료를 불러오지 못했습니다.')
    }
    list.push(...data as unknown as T[])
    if (list.length === count) return list
    if (!data.length || count === null || list.length > count) throw new Error('자료를 다시 확인하세요.')
  }
}

export async function readProgram(db: Db): Promise<Reference & { entries: Entry[] | null }> {
  const [people, sessions, records, data] = await Promise.all([
    all<Person>(db, 'athletes', 'id,name,grade,graduated_year'),
    all<Session>(db, 'schedules', 'id,type,title,date,end_date,location,description,participants'),
    all<SwimRecord>(db, 'records', 'id,athlete_id,event_name,record_date,record_time,rank,schedule_id,match_type,created_at'),
    all<{ id: string; revision: number; payload: object }>(db, table, 'id,revision,payload'),
  ])
  const entries = data?.map(r => {
    const parsed = entrySchema.safeParse({ ...r.payload, id: r.id, revision: r.revision })
    if (!parsed.success) throw new Error('일지 형식을 확인하세요.')
    return parsed.data
  }) ?? null
  return {
    athletes: people!.sort((a, b) => a.name.localeCompare(b.name, 'ko')),
    schedules: sessions!.sort((a, b) => b.date.localeCompare(a.date)), records: records!, entries,
  }
}

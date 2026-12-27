'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { logAudit } from './audit'
import { table, staffSession } from '@/lib/program/server'
import { entrySchema, type Entry } from '@/lib/program/journal'
import { weeklySchema, trainingDates } from '@/lib/program/week'
import { importId } from '@/lib/competition-keys'

const denied = { error: '승인된 지도진만 사용할 수 있습니다.' }
const conflict = { error: '다른 변경이 있거나 저장하지 못했습니다. 새로고침 후 확인하세요.' }

export async function confirmStaff(userId: string) {
  const auth = await staffSession()
  return auth !== null && userId === auth.userId
}

async function referencesExist(db: NonNullable<Awaited<ReturnType<typeof staffSession>>>['db'], rows: Entry[]) {
  const ids = [...new Set(rows.flatMap(row => [...Object.keys(row.marks), row.athlete]).filter(Boolean))]
  for (let i = 0; i < ids.length; i += 80) {
    const batch = ids.slice(i, i + 80)
    const { data } = await db.from('athletes').select('id').in('id', batch).eq('is_deleted', false)
    if (data?.length !== batch.length) return false
  }
  const schedules = [...new Set(rows.map(row => row.schedule).filter(Boolean))]
  if (schedules.length) {
    const { data } = await db.from('schedules').select('id,type').in('id', schedules).eq('is_deleted', false)
    if (!data || rows.some(r => r.schedule &&
        data.find(s => s.id === r.schedule)?.type !== (r.kind === 'training' ? 'training' : 'competition'))) return false
  }
  return true
}

export async function saveJournal(input: unknown, remove = false): Promise<{ error: string } | { saved: Entry }> {
  const auth = await staffSession()
  if (!auth) return denied
  const parsed = entrySchema.safeParse(input)
  if (!parsed.success) return { error: '입력값을 확인하세요.' }
  const { id, revision, ...payload } = parsed.data
  const { db } = auth
  if (remove && revision === 0) return conflict
  if (!remove && !await referencesExist(db, [parsed.data])) return { error: '선수 명단 또는 연결 일정이 변경되었습니다.' }
  const query = revision === 0
    ? db.from(table).insert({ id, payload })
    : db.from(table).update({ revision: revision + 1, ...(remove ? { is_deleted: true } : { payload }) })
      .eq('id', id).eq('revision', revision).eq('is_deleted', false)
  const { data, error } = await query.select('revision').single()
  if (error || !data) return conflict
  await logAudit(remove ? 'DELETE' : revision ? 'UPDATE' : 'CREATE', table, { id, kind: payload.kind })
  return { saved: { ...parsed.data, revision: data.revision } }
}

export async function addTrainingWeek(input: unknown) {
  const auth = await staffSession()
  if (!auth) return denied
  const parsed = weeklySchema.safeParse(input)
  if (!parsed.success) return { error: '시작일은 월요일로 정하고 훈련 내용과 장소를 확인하세요.' }
  const plan = parsed.data
  const dates = trainingDates(plan)
  const { db, userId } = auth
  const current = await db.from('schedules').select('date,title', { count: 'exact' })
    .eq('type', 'training').eq('is_deleted', false).in('date', dates.map(d => d.date))
  if (current.error || current.count !== current.data.length) return { error: '기존 일정을 대조하지 못했습니다.' }
  const additions = dates.filter(d => !current.data.some(r => r.date === d.date &&
    r.title.split(' · ').slice(0, 2).join(' · ') === plan.group + ' · ' + plan.type))
  if (additions.length) {
    // 같은 반과 날짜의 중복 저장은 DB 기본 키로도 방지한다.
    const { error } = await db.from('schedules').insert(additions.map(d => ({
      ...d, created_by: userId, id: importId(['weekly', plan.group, plan.type, d.date]),
    })))
    if (error) return { error: '일정을 등록할 수 없습니다. 삭제한 날짜는 새 일정 추가를 이용하세요.' }
    await logAudit('CREATE', 'schedules', { source: 'weekly', count: additions.length })
    revalidatePath('/dashboard/training')
  }
  return { count: additions.length, kept: dates.length - additions.length }
}

export async function transferJournal(input: unknown) {
  const auth = await staffSession()
  if (!auth) return denied
  const parsed = z.array(entrySchema).min(1).max(10).safeParse(input)
  if (!parsed.success) return { error: '가져올 일지를 확인하세요.' }
  if (!await referencesExist(auth.db, parsed.data)) return { error: '선수 명단 또는 연결 일정이 변경되었습니다.' }
  const rows = parsed.data.map(row => {
    const { id, ...payload } = row
    return { id, payload: { ...payload, revision: undefined } }
  })
  const { error } = await auth.db.from(table).insert(rows)
  if (error) return { error: '중복되었거나 가져올 수 없는 일지가 있습니다. 기존 일지를 확인하세요.' }
  await logAudit('CREATE', table, { count: rows.length, source: 'transfer' })
  revalidatePath('/dashboard/program')
  return { count: rows.length }
}

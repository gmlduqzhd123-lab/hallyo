'use server'

import { revalidatePath } from 'next/cache'
import { planResults, resultsSchema } from '@/lib/competition-results'
import { createClient } from '@/utils/supabase/server'
import { logAudit } from './audit'

type Preview = Extract<ReturnType<typeof planResults>, { preview: unknown }>['preview']
type ImportResult = { error: string } | { preview: Preview } | { saved: number }

// 미리보기와 실제 저장 모두 같은 권한 및 최신 DB 대조를 거칩니다.
export async function importResults(input: unknown, version?: string): Promise<ImportResult> {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }
  const { data: profile } = await db.from('users').select('role,status').eq('id', user.id).single()
  if (profile?.status !== 'approved' || !['admin', 'coach', 'developer'].includes(profile.role)) {
    return { error: '승인된 지도자 또는 관리자만 기록을 등록할 수 있습니다.' }
  }

  const parsed = resultsSchema.safeParse(input)
  if (!parsed.success) {
    const [index, column] = parsed.error.issues[0].path
    return { error: typeof index === 'number' ? (index + 2) + '행의 ' + String(column) + ' 값을 확인하세요.' : '1~500행의 경기결과가 필요합니다.' }
  }
  const dates = parsed.data.map(r => r.기록일).sort()
  const first = dates[0]
  const last = dates[dates.length - 1]
  const [athletes, meets, records] = await Promise.all([
    db.from('athletes').select('id,name,grade,gender', { count: 'exact' }).eq('is_deleted', false).is('graduated_year', null),
    db.from('schedules').select('id,title,date,end_date', { count: 'exact' }).eq('type', 'competition').eq('is_deleted', false)
      .gte('date', first.slice(0, 4) + '-01-01').lte('date', last.slice(0, 4) + '-12-31'),
    db.from('records').select('athlete_id,schedule_id,event_name,match_type,rank,record_time,record_date', { count: 'exact' })
      .eq('is_deleted', false).gte('record_date', first).lte('record_date', last),
  ])
  if ([athletes, meets, records].some(r => r.error || !r.data || r.count !== r.data.length)) {
    return { error: '대조할 자료를 모두 읽지 못했습니다. 기간을 나누어 다시 시도하세요.' }
  }
  const plan = planResults(parsed.data, { athletes: athletes.data!, meets: meets.data!, records: records.data! })
  if ('error' in plan) return plan
  const { preview, newMeets, additions } = plan
  if (!version) return { preview }
  if (version !== preview.version || !additions.length) {
    return { error: '대조 결과가 달라졌습니다. 파일을 다시 선택해 확인하세요.' }
  }
  if (newMeets.length) {
    const { error } = await db.from('schedules').insert(newMeets.map(meet => ({
      ...meet, type: 'competition', created_by: user.id,
      description: '경기결과 자료에 수록된 경기일 기준입니다. 전체 대회 기간과 다를 수 있습니다.',
    })))
    if (error) return { error: '새 대회를 등록하지 못했습니다. 대회 목록을 확인하고 다시 시도하세요.' }
    await logAudit('CREATE', 'schedules', { bulk: true, count: newMeets.length })
    revalidatePath('/dashboard/competitions')
  }
  // 하나의 INSERT로 모든 선수 기록을 저장합니다. 등록된 대회는 재시도 시 그대로 사용합니다.
  const { error } = await db.from('records').insert(additions)
  if (error) return { error: (newMeets.length ? '새 대회는 등록됐습니다. ' : '') + '경기결과 저장을 확인할 수 없습니다. 같은 파일로 다시 대조하세요.' }
  await logAudit('CREATE', 'records', { bulk: true, count: additions.length, relays: preview.relays })
  revalidatePath('/dashboard/competitions', 'layout')
  revalidatePath('/dashboard/records', 'layout')
  revalidatePath('/dashboard/record-analysis')
  return { saved: additions.length }
}

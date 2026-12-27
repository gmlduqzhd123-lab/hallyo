'use server'

import { revalidatePath } from 'next/cache'
import { planSchema, preparePlans } from '@/lib/competition-plans'
import { createClient } from '@/utils/supabase/server'
import { logAudit } from './audit'

type Preview = Extract<ReturnType<typeof preparePlans>, { preview: unknown }>['preview']
type Result = { error: string } | { preview: Preview } | { saved: number }

export async function importPlans(input: unknown, version?: string): Promise<Result> {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }
  const { data: profile } = await db.from('users').select('role,status').eq('id', user.id).single()
  if (profile?.status !== 'approved' || !['admin', 'coach', 'developer'].includes(profile.role)) {
    return { error: '승인된 지도자 또는 관리자만 참가계획을 등록할 수 있습니다.' }
  }
  const parsed = planSchema.safeParse(input)
  if (!parsed.success) {
    const [sheet, row, field] = parsed.error.issues[0].path
    return { error: typeof row === 'number' ? String(sheet) + ' ' + (row + 2) + '행의 ' + String(field) + ' 값을 확인하세요.'
      : '참가계획 1~30개, 참가선수 1~500명, 시설 200곳 이내의 파일을 선택하세요.' }
  }
  const starts = parsed.data.참가계획.map(p => p.참가시작일).sort()
  const [athletes, meets] = await Promise.all([
    db.from('athletes').select('id,name,grade,gender', { count: 'exact' }).eq('is_deleted', false).is('graduated_year', null),
    db.from('schedules').select('id,title,date,end_date,location,description,participants,accommodations,restaurants', { count: 'exact' })
      .eq('type', 'competition').eq('is_deleted', false)
      .gte('date', starts[0].slice(0, 4) + '-01-01').lte('date', starts[starts.length - 1].slice(0, 4) + '-12-31'),
  ])
  if (athletes.error || meets.error || athletes.count !== athletes.data.length || meets.count !== meets.data.length) {
    return { error: '대회나 재학생 명단을 모두 읽지 못했습니다. 다시 시도하세요.' }
  }
  const plan = preparePlans(parsed.data, { athletes: athletes.data, meets: meets.data })
  if ('error' in plan) return plan
  const { preview, changes } = plan
  if (!version) return { preview }
  if (version !== preview.version || !changes.length) {
    return { error: '대조 결과가 바뀌었습니다. 파일을 다시 선택해 확인하세요.' }
  }

  // 대회별로 명단과 시설을 한 번에 저장합니다. 중간 오류 후 재시도하면 반영된 대회는 건너뜁니다.
  let created = 0
  let updated = 0
  for (const change of changes) {
    if ('insert' in change) {
      const { error } = await db.from('schedules').insert({ ...change.insert, type: 'competition', created_by: user.id })
        .select('id').single()
      if (error) break
      created++
    } else {
      const { current, patch } = change
      let query = db.from('schedules').update(patch)
        .eq('id', current.id).eq('type', 'competition').eq('is_deleted', false)
        .eq('date', current.date).eq('title', current.title)
      // 빈 필드에 동시에 입력된 내용을 덮어쓰지 않습니다. 개인 정보는 요청 URL에 넣지 않습니다.
      for (const field of ['description', 'location', 'participants', 'accommodations', 'restaurants'] as const) {
        if (!(field in patch)) continue
        const value = current[field]
        if (value === null) query = query.is(field, null)
        else if (value === '') query = query.eq(field, '')
        else if (Array.isArray(value) && !value.length) query = query.eq(field, field === 'participants' ? '{}' : '[]')
      }
      const { error } = await query.select('id').single()
      if (error) break
      updated++
    }
  }
  if (created) await logAudit('CREATE', 'schedules', { source: 'plans', count: created })
  if (updated) await logAudit('UPDATE', 'schedules', { source: 'plans', count: updated })
  const saved = created + updated
  revalidatePath('/dashboard/competitions', 'layout')
  revalidatePath('/dashboard/training')
  if (saved !== changes.length) return { error: saved + '개 대회까지 반영을 확인했습니다. 같은 파일을 다시 선택해 남은 대회를 확인하세요.' }
  return { saved }
}

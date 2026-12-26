import { readFile } from 'node:fs/promises'
import { createClient } from '@/utils/supabase/server'
import { isAwardStaff, type AwardDetail } from '@/lib/award-roster'

const reply = (status: number, data: AwardDetail[] | null = null) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function GET(request: Request) {
  try {
    const db = await createClient()
    const { data: { user }, error: authError } = await db.auth.getUser()
    if (authError || !user) return reply(401)
    // The navigation cookie and client-side role are not authorization.
    const { data: profile, error } = await db.from('users').select('role,status').eq('id', user.id).single()
    if (error || profile?.status !== 'approved' || !isAwardStaff(profile.role)) return reply(403)

    const athleteId = new URL(request.url).searchParams.get('athleteId')
    let name: string | undefined
    if (athleteId !== null) {
      const { data: athlete, error } = await db.from('athletes').select('name')
        .eq('id', athleteId).eq('is_deleted', false).single()
      if (error || !athlete?.name) return reply(404)
      name = athlete.name
    }

    // Optional private file outside the repository for local development only.
    if (process.env.NODE_ENV === 'development' && process.env.AWARDS_PRIVATE_FILE) {
      const rows: AwardDetail[] = JSON.parse(await readFile(process.env.AWARDS_PRIVATE_FILE, 'utf8'))
      return reply(200, rows.filter(a => !name || a.members.includes(name)))
    }
    let query = db.from('swim_awards')
      .select('code,year,meet,scope,stage,division,event,prize,members,race_date,final_cs,source_page')
      .order('code')
    if (name) query = query.contains('members', [name])
    const { data, error: readError } = await query
    if (readError || !data || (!name && data.length !== 470)) return reply(503)
    return reply(200, data)
  } catch {
    return reply(503)
  }
}

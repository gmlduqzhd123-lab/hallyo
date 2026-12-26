import { createClient } from '@/utils/supabase/server'
import Link from 'next/link'
import { ArrowLeft, Timer, Trophy } from 'lucide-react'
import EventRecordChart from './EventRecordChart'
import EventRecordTable from './EventRecordTable'
import AddAthleteRecord from './AddAthleteRecord'
import type { SwimRecord } from '@/types/database'
import { isRelay, normalizeEventName } from '@/lib/record-import'
import { newestFirst, summarizeTimes } from '@/lib/swim-times'
import { AthleteAwards } from '@/components/awards/roster'
import { PUBLIC_ATHLETE_COLUMNS } from '@/lib/athletes'

async function recordEditor(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single()
  if (!profile || !['admin', 'developer', 'coach'].includes(profile.role)) return null

  const { data: schedules } = await supabase
    .from('schedules')
    .select('id, title')
    .eq('type', 'competition')
    .order('date', { ascending: false })
  return { role: profile.role, schedules: schedules ?? [] }
}

export default async function AthleteRecordsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const [athleteResult, recordResult, editor] = await Promise.all([
    supabase.from('athletes').select(PUBLIC_ATHLETE_COLUMNS).eq('id', id).eq('is_deleted', false).maybeSingle(),
    supabase.from('records').select('*, schedules(title, location)')
      .eq('athlete_id', id).eq('is_deleted', false).order('record_date', { ascending: false }),
    recordEditor(supabase),
  ])
  if (athleteResult.error || recordResult.error) throw new Error('선수 기록 조회 실패')
  const athlete = athleteResult.data
  if (!athlete) {
    return (
      <div className="panel p-5 space-y-4">
        <p role="alert">선수 정보를 찾을 수 없습니다.</p>
        <Link href="/dashboard/records" scroll={false} className="utility">선수 목록으로 돌아가기</Link>
      </div>
    )
  }
  const records = recordResult.data as SwimRecord[]

  const recordsByEvent = Object.groupBy(
    records.sort(newestFirst), record => normalizeEventName(record.event_name)
  )

  return (
    <div className="space-y-6">
      <Link scroll={false} href="/dashboard/records" className="inline-flex items-center text-slate-500 hover:text-accent-navy transition-colors font-bold gap-2">
        <ArrowLeft className="w-5 h-5" />
        선수 목록으로 돌아가기
      </Link>

      <div className="bg-white p-5 md:p-8 rounded-3xl shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5">
          <Timer className="w-48 h-48" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="bg-indigo-100 text-indigo-700 px-4 py-1.5 rounded-full text-sm font-black border border-indigo-200">
                {athlete?.grade}학년
              </span>
              {athlete?.gender && (
                <span className="bg-slate-100 text-slate-600 px-4 py-1.5 rounded-full text-sm font-bold border border-slate-200">
                  {athlete.gender === 'M' ? '남성' : athlete.gender === 'F' ? '여성' : athlete.gender}
                </span>
              )}
            </div>
            <h1 className="text-2xl md:text-4xl font-black text-accent-navy mb-2 break-keep">{athlete?.name} 선수의 기록</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link className="utility text-primary" href={'/dashboard/record-analysis?athleteId=' + id}>기록 분석</Link>
            {editor && <AddAthleteRecord athleteId={id} userRole={editor.role} schedules={editor.schedules} />}
          </div>
        </div>
      </div>

      <AthleteAwards athleteId={id} name={athlete.name} />
      <div className="space-y-8">
        {Object.keys(recordsByEvent).length === 0 ? (
          <div className="bg-white p-12 rounded-3xl border border-slate-100 shadow-sm text-center">
            <Trophy className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 font-medium">등록된 대회 기록이 없습니다.</p>
          </div>
        ) : (
          Object.entries(recordsByEvent).map(([event, eventRecords = []]) => (
            <div key={event} className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-indigo-500" />
                <h2 className="text-lg font-black text-accent-navy">{event}</h2>
              </div>
              
              {isRelay(event) ? (
                <p className="px-6 py-3 text-sm text-primary">단체전 팀 기록 · 개인 최고 기록에서 제외</p>
              ) : <dl className="grid grid-cols-3 text-center py-4 divide-x border-b">
                {summarizeTimes(eventRecords.map(r => Number(r.record_time))).map(({ label, value }) => (
                  <div key={label}>
                    <dt className="text-xs sm:text-sm text-slate-600">{label}</dt>
                    <dd className="mt-1 font-bold text-primary text-sm sm:text-xl tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>}
              {/* Add the Chart here if there are at least 2 data points for a meaningful trend */}
              {!isRelay(event) && eventRecords.length > 1 && (
                <div className="px-6 pt-6 pb-2 border-b border-slate-50">
                  <h3 className="text-sm font-bold text-slate-500 mb-2">기록 성장 추이</h3>
                  <EventRecordChart records={eventRecords} />
                </div>
              )}

              <EventRecordTable eventRecords={eventRecords} userRole={editor?.role ?? ''} athleteId={id} />
            </div>
          ))
        )}
      </div>
    </div>
  )
}

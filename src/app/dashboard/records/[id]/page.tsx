import { createClient } from '@/utils/supabase/server'
import Link from 'next/link'
import { ArrowLeft, Timer, Trophy } from 'lucide-react'
import EventRecordChart from './EventRecordChart'
import EventRecordTable from './EventRecordTable'
import AddAthleteRecord from './AddAthleteRecord'
import type { SwimRecord } from '@/types/database'
import { normalizeEventName } from '@/lib/record-import'
import { newestFirst, summarizeTimes } from '@/lib/swim-times'
import { AthleteAwards } from '@/components/awards/roster'
import { PUBLIC_ATHLETE_COLUMNS } from '@/lib/athletes'

export default async function AthleteRecordsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params
  const id = resolvedParams.id
  const supabase = await createClient()

  const { data: athlete, error: athleteError } = await supabase
    .from('athletes')
    .select(PUBLIC_ATHLETE_COLUMNS)
    .eq('id', id)
    .single()

  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = !user ? { data: null } : await supabase
    .from('users')
    .select('role')
    .eq('id', user?.id)
    .single()
  const userRole = profile?.role || ''

  const { data: recordRows, error: recordsError } = await supabase
    .from('records')
    .select('*, schedules(title, location)')
    .eq('athlete_id', id)
    .eq('is_deleted', false)
    .order('record_date', { ascending: false })
  if (athleteError || recordsError || !athlete) {
    return <div className="panel p-5" role="alert">기록을 불러오지 못했습니다. <Link className="text-primary underline" href="/dashboard/records">목록에서 다시 선택</Link></div>
  }
  const records = recordRows as SwimRecord[] | null

  const { data: schedules } = await supabase
    .from('schedules')
    .select('id, title')
    .eq('type', 'competition')
    .order('date', { ascending: false })

  const recordsByEvent = Object.groupBy(
    (records ?? []).sort(newestFirst), record => normalizeEventName(record.event_name)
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
            <AddAthleteRecord athleteId={id} userRole={userRole} schedules={schedules || []} />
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
              
              <dl className="grid grid-cols-3 text-center py-4 divide-x border-b">
                {summarizeTimes(eventRecords.map(r => Number(r.record_time))).map(({ label, value }) => (
                  <div key={label}>
                    <dt className="text-xs sm:text-sm text-slate-600">{label}</dt>
                    <dd className="mt-1 font-bold text-primary text-sm sm:text-xl tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              {/* Add the Chart here if there are at least 2 data points for a meaningful trend */}
              {eventRecords.length > 1 && (
                <div className="px-6 pt-6 pb-2 border-b border-slate-50">
                  <h3 className="text-sm font-bold text-slate-500 mb-2">기록 성장 추이</h3>
                  <EventRecordChart records={eventRecords} />
                </div>
              )}

              <EventRecordTable eventRecords={eventRecords} userRole={userRole} athleteId={id} />
            </div>
          ))
        )}
      </div>
    </div>
  )
}

'use client'

import { useContext, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/utils/supabase/client'
import { normalizeEventName } from '@/lib/record-import'
import { newestFirst, summarizeTimes } from '@/lib/swim-times'
import { DashboardRole } from './role'

function Retry({ retry }: { retry: () => void }) {
  return <p role="alert">정보를 불러오지 못했습니다. <button className="utility" onClick={retry}>다시 시도</button></p>
}

function PersonalRecords({ id }: { id: string }) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['home-records', id],
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await createClient().from('records')
        .select('event_name,record_time,record_date,match_type').eq('athlete_id', id).eq('is_deleted', false).not('event_name', 'like', '%계영%')
        .order('record_date', { ascending: false }).order('created_at', { ascending: false })
      if (error) throw error
      return data.sort(newestFirst)
    },
  })
  if (isPending) return <p role="status">기록을 확인하고 있어요.</p>
  if (isError) return <Retry retry={refetch} />
  const latest = data[0]
  const times = data
    .filter(r => normalizeEventName(r.event_name) === normalizeEventName(latest.event_name))
    .map(r => Number(r.record_time))
  return <>
    {latest ? <>
      <p className="font-bold">{latest.event_name} <span className="text-sm font-normal text-slate-600">{latest.record_date}</span></p>
      <dl className="grid grid-cols-3 divide-x text-center">
        {summarizeTimes(times).map(({ label, value }) =>
          <div key={label}><dt className="text-xs text-slate-600">{label}</dt><dd className="text-sm sm:text-xl font-bold text-primary">{value}</dd></div>
        )}
      </dl>
    </> : <p>아직 등록된 기록이 없습니다.</p>}
    <div className="flex gap-2">
      <Link className="utility flex-1" href={'/dashboard/records/' + id}>전체 기록</Link>
      <Link className="utility flex-1" href={'/dashboard/record-analysis?athleteId=' + id}>성장 추이</Link>
    </div>
  </>
}

function AthletePicker({ parent }: { parent: boolean }) {
  const [choice, setChoice] = useState<string>()
  const [storageFailed, setStorageFailed] = useState(false)
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['home-picker'],
    gcTime: 0,
    queryFn: async () => {
      const client = createClient()
      const { data: auth } = await client.auth.getUser()
      if (!auth.user) throw new Error('로그인이 필요합니다.')
      const { data: athletes, error } = await client.from('athletes').select('id,name,grade')
        .eq('is_deleted', false).is('graduated_year', null).order('name')
      if (error) throw error
      const storageKey = 'hallyo:favorite:' + auth.user.id
      let saved = ''
      try { saved = localStorage.getItem(storageKey) || '' } catch { /* 저장이 차단돼도 조회할 수 있습니다. */ }
      return { athletes, storageKey, saved }
    },
  })
  if (isPending) return <p role="status">선수 목록을 불러오고 있어요.</p>
  if (isError) return <Retry retry={refetch} />
  const id = data.athletes.find(a => a.id === (choice ?? data.saved))?.id ?? ''
  function select(next: string) {
    if (!data) return
    setChoice(next)
    try {
      if (next) localStorage.setItem(data.storageKey, next)
      else localStorage.removeItem(data.storageKey)
      setStorageFailed(false)
    } catch { setStorageFailed(true) }
  }
  return <>
    <div className="flex flex-wrap items-center gap-3">
      <h2 className="text-lg">{parent ? '자녀 기록' : '내 기록'}</h2>
      <select aria-label="기록을 확인할 선수" value={id} className="flex-1 max-w-full min-h-11 rounded-xl border px-3" onChange={e => select(e.target.value)}>
        <option value="">{data.athletes.length ? '선수 선택' : '등록된 선수가 없습니다'}</option>
        {data.athletes.map(a => <option key={a.id} value={a.id}>{a.name} {a.grade && '· ' + a.grade + '학년'}</option>)}
      </select>
      {id && <button className="utility" onClick={() => select('')}>선택 해제</button>}
    </div>
    {id && <PersonalRecords id={id} />}
    <p className="text-xs text-slate-600">{storageFailed ? '선택을 저장할 수 없습니다. 브라우저의 저장소 설정을 확인하세요.' : '선택은 이 브라우저에서만 기억하며 조회 권한은 바뀌지 않습니다.'}</p>
  </>
}

function PendingApprovals({ developer }: { developer: boolean }) {
  const { data, isError, isPending, refetch } = useQuery({
    queryKey: ['home-approvals', developer],
    staleTime: 0,
    queryFn: () => Promise.all([
      ['photos', '활동 사진', 'photos'],
      ['training_videos', '수영 영상', 'videos'],
      ['competition_videos', '대회 영상', 'competition-videos'],
      ...(developer ? [['users', '회원 가입', 'settings']] : []),
    ].map(async ([table, title, path]) => {
      let query = createClient().from(table).select('id', { count: 'exact', head: true }).eq('status', 'pending')
      if (table !== 'users') query = query.eq('is_deleted', false)
      const { count, error } = await query
      if (error) throw error
      return { title, path, count }
    })),
  })
  return <>
    <h2 className="text-lg">승인 대기</h2>
    {isError ? <Retry retry={refetch} /> : isPending ? <p role="status">승인 요청을 확인하고 있어요.</p> :
      <div className="flex flex-wrap gap-2">{data.map(({ title, path, count }) =>
        <Link key={path} className="utility" href={'/dashboard/' + path}>{title} <strong className="text-primary">{count}건</strong></Link>
      )}</div>}
  </>
}

function TeamTools() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['home-competitions'],
    staleTime: 0,
    queryFn: async () => {
      const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date())
      const { data, error } = await createClient().from('schedules').select('id,title,date')
        .eq('type', 'competition').eq('is_deleted', false).lte('date', today)
        .order('date', { ascending: false }).limit(3)
      if (error) throw error
      return data
    },
  })
  return <>
    <div className="flex items-center justify-between">
      <h2 className="text-lg">대회 기록 입력</h2>
      <Link className="utility" href="/dashboard/athletes">선수 관리</Link>
    </div>
    {isError ? <Retry retry={refetch} /> : isPending ? <p role="status">대회를 확인하고 있어요.</p> :
      !data.length ? <p>시작한 대회가 없습니다.</p> :
      data.map(row => (
        <Link key={row.id} className="flex items-center gap-3 min-h-11" href={'/dashboard/competitions/' + row.id + '#record-entry'}>
          <span className="min-w-0 flex-1 text-sm">{row.title}<span className="block text-slate-500 text-xs">{row.date}</span></span>
          <strong className="text-primary text-sm">기록 입력 →</strong>
        </Link>
      ))}
  </>
}

export function RoleTools() {
  const role = useContext(DashboardRole)
  if (!role || role === 'guest') return null
  return (
    <section className="panel p-4 sm:p-5 space-y-4">
      {role === 'parents' || role === 'athlete' ? <AthletePicker parent={role === 'parents'} /> : ['coach', 'admin', 'developer'].includes(role) && <>
        {(role === 'admin' || role === 'developer') && <PendingApprovals developer={role === 'developer'} />}
        <TeamTools />
      </>}
    </section>
  )
}

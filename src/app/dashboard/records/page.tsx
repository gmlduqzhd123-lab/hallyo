'use client'

import { useContext, useLayoutEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import Link, { useLinkStatus } from 'next/link'
import { ChevronRight, LoaderCircle, Search } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { ListState } from './list-state'

function RecordLinkStatus() {
  const { pending } = useLinkStatus()
  if (!pending) return <ChevronRight size={20} aria-hidden className="text-primary" />
  return (
    <span role="status" className="flex shrink-0 items-center gap-2 text-sm text-primary">
      <LoaderCircle size={18} aria-hidden className="motion-safe:animate-spin" />기록 여는 중
    </span>
  )
}

export default function SchoolRecords() {
  const { filters, update } = useContext(ListState)
  const { grade, name, scroll } = filters
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['school-record-list'],
    queryFn: async () => {
      const { data, error } = await createClient().from('athletes').select('id,name,grade,gender')
        .eq('is_deleted', false).is('graduated_year', null)
        .order('grade', { ascending: false }).order('name')
      if (error) throw error
      return data
    },
  })

  useLayoutEffect(() => {
    if (!scroll || !data) return
    // Next.js의 경로 이동 스크롤 처리가 끝난 뒤 명단 위치를 복원합니다.
    const frame = requestAnimationFrame(() => window.scrollTo(0, scroll))
    return () => cancelAnimationFrame(frame)
  }, [scroll, data])

  const rows = data?.filter(a => (!grade || String(a.grade) === grade) && a.name.includes(name.trim())) ?? []
  const grades = [...new Set(data?.map(a => a.grade).filter(Boolean))].sort()
  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row gap-3">
        <label className="panel flex items-center px-4 gap-2 flex-1 focus-within:ring-2 ring-primary">
          <Search className="text-slate-500" size={18} />
          <input type="search" autoComplete="off" aria-label="선수 이름" placeholder="선수 이름으로 검색" value={name}
            onChange={e => update({ name: e.target.value, grade, scroll: 0 })} className="min-w-0 flex-1 py-3 outline-none" />
        </label>
        <div role="group" aria-label="학년" className="flex gap-2 flex-wrap">
          {['', ...grades.map(String)].map(g =>
            <button key={g} className="utility aria-pressed:bg-sky-100 aria-pressed:text-primary aria-pressed:border-primary"
              aria-pressed={grade === g} onClick={() => update({ name, grade: g, scroll: 0 })}>{g ? g + '학년' : '전체'}</button>
          )}
        </div>
      </div>
      {isPending ? <p role="status">선수 목록을 불러오고 있어요.</p>
        : isError ? <p role="alert">선수를 불러오지 못했습니다. <button className="utility" onClick={() => refetch()}>다시 시도</button></p>
        : <>
          <div className="flex items-center justify-between text-sm text-slate-600 min-h-11">
            <span role="status">우리 학교 · {rows.length}명</span>
            {(name || grade) && <button className="font-bold text-primary py-3" onClick={() => update({ name: '', grade: '', scroll: 0 })}>검색 초기화</button>}
          </div>
          {!rows.length && <p className="panel p-6 text-center">{data.length ? '선수 이름이나 학년을 바꿔 보세요.' : '등록된 선수가 없습니다.'}</p>}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {rows.map(a => (
              <Link key={a.id} href={'/dashboard/records/' + a.id} prefetch={false}
                onNavigate={() => update({ ...filters, scroll: window.scrollY })}
                className="panel p-4 flex items-center justify-between gap-2 hover:border-primary active:bg-sky-50 has-[[role=status]]:border-primary has-[[role=status]]:bg-sky-50">
                <span><strong>{a.name}</strong><span className="block text-sm text-slate-600 mt-1">
                  {a.grade ? a.grade + '학년' : '학년 미등록'} · {a.gender === 'M' ? '남' : '여'}
                </span></span>
                <RecordLinkStatus />
              </Link>
            ))}
          </div>
        </>}
    </div>
  )
}

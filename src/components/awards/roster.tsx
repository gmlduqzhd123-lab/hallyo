'use client'

import { useContext, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Medal } from 'lucide-react'
import { DashboardRole } from '@/components/dashboard/role'
import { bestFinals, isAwardStaff, type AwardDetail } from '@/lib/award-roster'
import { kindOf } from '@/lib/awards'
import { formatTimeSeconds } from '@/utils/time'
import { MedalSummary } from './statistics'

interface Athlete {
  athleteId: string
  name: string
}

export function AthleteAwards({ athleteId, name }: Athlete) {
  const role = useContext(DashboardRole)
  const [open, setOpen] = useState(false)
  if (!isAwardStaff(role)) return null
  return (
    <section className="panel p-4 space-y-3 print:hidden">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="utility text-primary">
        <Medal size={18} />{open ? '수상 명세 닫기' : '이름이 같은 수상 내역 확인'}
      </button>
      {open && <AwardRoster athlete={{ athleteId, name }} />}
    </section>
  )
}

export function AwardRoster({ athlete }: { athlete?: Athlete }) {
  const role = useContext(DashboardRole)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('')
  const { data, isPending, isError, refetch } = useQuery<AwardDetail[]>({
    queryKey: ['award-roster', role, athlete?.athleteId],
    enabled: isAwardStaff(role),
    gcTime: 0, staleTime: 0, retry: false,
    queryFn: async ({ signal }) => {
      const suffix = athlete ? '?athleteId=' + encodeURIComponent(athlete.athleteId) : ''
      const res = await fetch('/api/awards' + suffix, { signal, cache: 'no-store', redirect: 'error' })
      if (!res.ok) throw new Error('수상 명세 조회 실패')
      return res.json()
    },
  })
  if (!isAwardStaff(role)) return null
  if (isPending) return <p role="status">수상 명세를 조회하고 있습니다.</p>
  if (isError) return (
    <div role="alert" className="panel p-4">
      <p>수상 명세를 열 수 없습니다. 로그인 상태와 명세 등록 여부를 확인해 주세요.</p>
      <button className="utility mt-3" onClick={() => refetch()}>다시 시도</button>
    </div>
  )
  const names = [...new Set(data.flatMap(a => a.members))].filter(s => s.includes(query.trim())).sort((a, b) => a.localeCompare(b, 'ko'))
  const name = athlete?.name ?? selected
  const candidates = name ? data.filter(a => a.members.includes(name)).reverse() : []
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">지도자·관리자 전용입니다. 원문에 같은 이름이 있는 내역을 표시합니다. 동명이인은 연도와 부문을 확인해 구분해 주세요. 선수 프로필과 공식 기록은 변경되지 않습니다.</p>
      {!athlete && (
        <div className="grid gap-2 sm:grid-cols-2">
          <input type="search" autoComplete="off" aria-label="선수 이름 검색" placeholder="선수 이름 검색"
            className="utility text-base min-w-0" value={query} onChange={e => { setQuery(e.target.value); setSelected('') }} />
          <select aria-label="수상 명세 이름 선택" className="utility" value={selected} onChange={e => setSelected(e.target.value)}>
            <option value="">{names.length ? '이름 선택 · ' + names.length + '개' : '일치하는 이름 없음'}</option>
            {names.map(n => <option key={n}>{n}</option>)}
          </select>
        </div>
      )}
      {name && (candidates.length
        ? <MedalCase key={name} name={name} candidates={candidates} />
        : <p role="status">이 이름으로 수록된 내역이 없습니다.</p>)}
    </div>
  )
}

function MedalCase({ name, candidates }: { name: string; candidates: AwardDetail[] }) {
  const [excluded, setExcluded] = useState<string[]>([])
  const rows = candidates.filter(row => !excluded.includes(row.code))
  const finals = bestFinals(rows)
  return (
    <section className="space-y-3">
      <h2 className="text-lg text-accent-navy">{name} · 선택한 수상 내역</h2>
      <MedalSummary rows={rows} />
      {finals.length > 0 && (
        <div className="panel p-4">
          <h3>종목별 가장 빠른 결승 기록</h3>
          <p className="text-sm text-slate-600 mt-1">선택한 개인전 중 결승 기록이 있는 입상 내역 기준입니다.</p>
          <dl className="divide-y mt-2">
            {finals.map(({ best, first, count }) => (
              <div key={best.event} className="py-2 flex gap-2 justify-between flex-wrap text-sm">
                <dt>{best.event} · {count}건</dt>
                <dd className="font-bold text-primary">
                  {best.race_date} · {formatTimeSeconds(Number(best.final_cs) / 100)}
                  {Number(best.final_cs) < Number(first.final_cs) &&
                    ' · 선택한 첫 기록 대비 ' + ((Number(first.final_cs) - Number(best.final_cs)) / 100).toFixed(2) + '초 단축'}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      <div className="flex items-center gap-3 flex-wrap justify-between">
        <span className="text-sm">집계할 내역을 선택하세요. 선택은 이 화면에서만 유지됩니다.</span>
        <button className="utility" onClick={() => setExcluded(excluded.length ? [] : candidates.map(a => a.code))}>
          {excluded.length ? '전체 선택' : '전체 해제'}
        </button>
      </div>
      <ul className="panel divide-y">
        {candidates.map(row => {
          const checked = !excluded.includes(row.code)
          return <li key={row.code}>
            <label className="flex items-start gap-3 p-4 cursor-pointer">
              <input type="checkbox" checked={checked} className="mt-1 size-5 shrink-0" onChange={() =>
                setExcluded(checked ? [...excluded, row.code] : excluded.filter(c => c !== row.code))} />
              <span className="space-y-1 text-sm">
                <strong className="block">{row.race_date ?? row.year + '년'} · {row.meet}</strong>
                <span className="block">{row.division} · {row.event} · <b className="text-primary">{row.prize}</b>
                  {row.final_cs !== null && ' · ' + formatTimeSeconds(row.final_cs / 100)}
                </span>
                {kindOf(row) === '단체전' && <span className="block">출전 선수 · {row.members.join(' · ')}</span>}
                <span className="block text-xs text-slate-600">수상 코드 {row.code} · 원문 {row.source_page}쪽</span>
              </span>
            </label>
          </li>
        })}
      </ul>
    </section>
  )
}

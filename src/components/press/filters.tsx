'use client'

import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { RotateCcw, Search } from 'lucide-react'
import { categories } from '@/data/press-topics'
import { emptyPressFilters, outlets, pressQuery, pressYears, readFilters, searchPress, type PressFilters } from '@/lib/press'

export function usePressFilters() {
  const search = useSearchParams()
  const [filters, setFilters] = useState(() => readFilters(search))
  const groups = searchPress(filters)
  function change(patch: Partial<PressFilters>) {
    const next = { ...filters, ...patch }
    setFilters(next)
    window.history.replaceState(null, '', window.location.pathname + pressQuery(next))
  }
  return { filters, groups, articles: groups.flatMap(g => g.articles), change }
}

const field = 'w-full min-w-0 rounded-xl border bg-white px-2 min-h-11 text-sm text-slate-800'

export function PressFiltersBar({ filters, change }: Pick<ReturnType<typeof usePressFilters>, 'filters' | 'change'>) {
  const select = (key: 'year' | 'category' | 'outlet', label: string, options: readonly string[]) => (
    <select className={field} aria-label={label} value={filters[key]} onChange={e => change({ [key]: e.target.value })}>
      <option value="">전체 {label}</option>
      {options.map(option => <option key={option} value={option}>{option}{key === 'year' ? '년' : ''}</option>)}
    </select>
  )
  return (
    <section className="panel p-3 sm:p-4 space-y-2.5 print:hidden" aria-label="기사 검색 조건">
      <div className="flex items-center gap-2">
        <label className="flex-1 relative min-w-0">
          <Search size={17} aria-hidden className="absolute left-3 top-3.5 text-slate-500" />
          <input type="search" value={filters.q} onChange={e => change({ q: e.target.value })}
            aria-label="보도 기사 검색" placeholder="대회·매체·기사 번호" className={field + ' pl-9'} />
        </label>
        <button onClick={() => change(emptyPressFilters)} className="utility shrink-0"><RotateCcw size={15} />초기화</button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_1.35fr_auto] gap-2">
        {select('year', '연도', pressYears)}
        {select('category', '분류', categories)}
        {select('outlet', '매체', outlets)}
        <label className="min-h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer text-primary sm:px-2">
          <input type="checkbox" checked={filters.official === '1'} className="size-4" onChange={e => change({ official: e.target.checked ? '1' : '' })} />
          보도자료만
        </label>
      </div>
    </section>
  )
}

export function PressEmpty({ reset }: { reset: () => void }) {
  return (
    <div role="status" className="panel text-center p-7">
      <p>조건에 맞는 기사가 없습니다.</p>
      <button className="utility text-primary mt-3" onClick={reset}>전체 기사 보기</button>
    </div>
  )
}

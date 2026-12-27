'use client'

import { AwardGrid } from '@/components/program/history'
import Link from 'next/link'
import { useContext, useState } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { DashboardRole } from '@/components/dashboard/role'
import {
  awards, distances, noFilters, period, prizes, scopeLabel, selectAwards, source, strokes, years,
  type Filters, type Group,
} from '@/lib/awards'
import { isAwardStaff } from '@/lib/award-roster'
import { PrintReport, ReportActions } from './report'
import { AwardRoster } from './roster'
import { Breakdown, MedalSummary } from './statistics'

const groups: Group[] = ['연도별', '대회별', '종목별']
const fieldClass = 'block w-full min-w-0 rounded-xl bg-white border px-2 py-2.5 text-sm min-h-11'

export function AwardExplorer({ year, scope, meet }: { year: string; scope: string; meet: string }) {
  const role = useContext(DashboardRole)
  const [by, setBy] = useState<Group | '선수별'>('연도별')
  const [filters, setFilters] = useState({ ...noFilters, year, scope, search: meet })
  const [showMore, setShowMore] = useState(false)
  const rows = selectAwards(awards, filters)
  const field = (key: keyof Filters, label: string, options: string[]) => (
    <select aria-label={label} className={fieldClass} value={filters[key]}
      onChange={e => setFilters({ ...filters, [key]: e.target.value })}>
      <option value="">{label} 전체</option>
      {options.map(value => <option key={value} value={value}>{key === 'year' ? value + '년' : scopeLabel(value)}</option>)}
    </select>
  )
  const active = !isAwardStaff(role) && by === '선수별' ? '연도별' : by
  const tabs = isAwardStaff(role) ? [...groups, '선수별' as const] : groups
  return (
    <div className="max-w-5xl mx-auto">
      <div className="space-y-4 print:hidden">
        <div className="flex flex-wrap gap-2 justify-between items-center">
          <div>
            <h1 className="text-2xl text-accent-navy">역대 수상 실적</h1>
            <p className="text-sm text-slate-600 mt-1">{period} · 2019~2020년 미수록</p>
          </div>
          <Link href="/dashboard/hall-of-fame/coach" className="utility text-primary">나명심 코치 소개 <ArrowRight size={15} /></Link>
        </div>
        <div role="group" aria-label="집계 기준" className="flex gap-1 bg-slate-200/70 rounded-xl p-1">
          {tabs.map(tab => <button key={tab} aria-pressed={active === tab} onClick={() => setBy(tab)}
            className="flex-1 rounded-lg min-h-11 text-sm font-bold text-slate-600 aria-pressed:bg-white aria-pressed:text-primary aria-pressed:shadow-sm">{tab}</button>)}
        </div>
        {active === '선수별' && isAwardStaff(role) && <AwardRoster />}
        {active !== '선수별' && <>
          <section className="panel p-3 sm:p-4 space-y-2" aria-label="실적 필터">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {field('year', '연도', years)}
              {field('scope', '대회 구분', ['전국', '지역', '본선', '선발전'])}
              <div id="award-more" className={showMore ? 'contents' : 'hidden sm:contents'}>
                {field('kind', '유형', ['개인전', '단체전', '특별상'])}
                {field('stroke', '종목', strokes)}
                {field('distance', '거리', distances)}
                {field('prize', '순위', prizes)}
              </div>
            </div>
            <div className="flex gap-2">
              <input type="search" aria-label="대회명 검색" placeholder="대회명 검색" className={fieldClass}
                value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} />
              <button aria-controls="award-more" aria-expanded={showMore} className="utility shrink-0 sm:hidden"
                onClick={() => setShowMore(!showMore)}>{showMore ? '접기' : '상세 필터'}</button>
              <button className="utility shrink-0" onClick={() => setFilters(noFilters)}><RotateCcw size={15} />초기화</button>
            </div>
          </section>
          {rows.length ? <>
            <MedalSummary rows={rows} />
            <AwardGrid rows={rows} />
            <ReportActions rows={rows} filters={filters} />
            <Breakdown key={active} rows={rows} by={active} />
          </> : (
            <div className="panel text-center p-6" role="status">
              <p>조건에 맞는 수상 내역이 없습니다.</p>
              <button className="utility mt-3 text-primary" onClick={() => setFilters(noFilters)}>전체 실적 보기</button>
            </div>
          )}
          <p className="text-sm text-slate-600 leading-relaxed">
            {source} · 명세 5~21쪽<br />단체전은 팀당 한 건입니다. 특별상은 순위 집계에서 분리했습니다.
            전국소년체육대회 본선에는 도대표 선발전이 포함되지 않습니다.
          </p>
        </>}
      </div>
      {active !== '선수별' && rows.length > 0 && <PrintReport rows={rows} filters={filters} />}
    </div>
  )
}

'use client'

import Link from 'next/link'
import { ChartColumn, ChevronRight, Newspaper } from 'lucide-react'
import { emptyPressFilters, featured, issuer, pressPeriod, pressQuery, pressSource, pressStats } from '@/lib/press'
import { pressRoot, topicPath } from '@/lib/press-meets'
import { PressEmpty, PressFiltersBar, usePressFilters } from './filters'

export function PressCatalog() {
  const { filters, groups, articles, change } = usePressFilters()
  const query = pressQuery(filters)
  const stats = pressStats(articles)
  return (
    <>
      <section className="bg-accent-navy rounded-2xl text-white p-5 sm:p-7 sm:flex items-center justify-between gap-4">
        <div>
          <span className="text-sm font-bold text-sky-200 flex gap-2 items-center"><Newspaper size={16} />한려초 수영부 역사관 · 2007–2026</span>
          <h1 className="text-2xl sm:text-3xl mt-2">보도 기사</h1>
          <p className="mt-1 text-sm text-blue-100">수영부 269건과 동문 23건을 대회와 주제별로 모았습니다.</p>
        </div>
        <Link href={pressRoot + '/report' + query} className="utility text-primary mt-4 sm:mt-0 shrink-0"><ChartColumn size={16} />통계 및 보고서</Link>
      </section>
      <PressFiltersBar filters={filters} change={change} />
      <div className="flex items-baseline justify-between flex-wrap gap-1">
        <h2 className="text-lg text-accent-navy" aria-live="polite">{stats.topics}개 주제 · 기사 {stats.total}건</h2>
        <span className="text-sm text-slate-600">{stats.media}개 매체·기관 · 보도자료 {stats.releases}건 포함</span>
      </div>
      {!groups.length ? <PressEmpty reset={() => change(emptyPressFilters)} /> :
        <div className="grid lg:grid-cols-2 gap-3">
          {groups.map(group => {
            const lead = featured(group)
            return (
              <Link href={topicPath(group.id) + query} key={group.id} prefetch={false} className="panel p-4 sm:p-5 flex flex-col hover:border-primary/50 transition-colors">
                <div className="text-sm flex gap-2 items-center font-bold">
                  <span className="text-primary">{pressPeriod(group.articles)}년</span>
                  <span className="text-slate-600">{group.category}</span>
                  <span className="ml-auto text-primary flex items-center">{group.articles.length}건 <ChevronRight size={16} /></span>
                </div>
                <h3 className="mt-2 text-lg text-accent-navy">{group.title}</h3>
                <p className="text-sm text-slate-600 mt-1.5 mb-3 leading-relaxed">{group.summary}</p>
                <div className="mt-auto border-t pt-3 text-xs text-slate-600 flex gap-2 items-center flex-wrap">
                  {lead.releasePage ? <span className="font-bold text-teal-800">보도자료 · {issuer(lead)}</span>
                    : <span>대표 기사 · {lead.outlet}</span>}
                  <time dateTime={lead.published}>{lead.published}</time>
                  {group.caution && <b className="text-amber-800">자료 확인 필요</b>}
                </div>
              </Link>
            )
          })}
        </div>
      }
      <p className="text-xs text-slate-600 leading-relaxed">{pressSource}<br />학교가 직접 등록한 기사와 사진은 상단 등록 기사에서 볼 수 있습니다.</p>
    </>
  )
}

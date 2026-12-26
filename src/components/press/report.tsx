'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FileSpreadsheet, Printer } from 'lucide-react'
import { toast } from 'sonner'
import { pressRoot, topicPath } from '@/lib/press-meets'
import { emptyPressFilters, featured, pressQuery, pressSource, pressStats } from '@/lib/press'
import { pressByOutlet, pressReportNote, pressReportTitle, reportScope, savePressBook, yearlyPress } from '@/lib/press-report'
import { PressEmpty, PressFiltersBar, usePressFilters } from './filters'

export function PressReport() {
  const { filters, change, articles, groups } = usePressFilters()
  const [busy, setBusy] = useState(false)
  const summary = pressStats(articles)
  const years = yearlyPress(articles)
  const peak = Math.max(1, ...years.map(row => row.total))
  const highlights = [...groups].sort((a, b) => b.articles.length - a.articles.length).slice(0, 4)
  const media = pressByOutlet(articles)
  const query = pressQuery(filters)
  async function download() {
    setBusy(true)
    try {
      await savePressBook(groups, filters)
    } catch {
      toast.error('보고서를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <div className="print:hidden">
        <h1 className="text-2xl text-accent-navy">보도 통계와 보고서</h1>
        <p className="text-sm text-slate-600 mt-1">기사 모음에 수록된 자료를 집계합니다. 등록 기사를 더해 중복 계산하지 않습니다.</p>
      </div>
      <PressFiltersBar filters={filters} change={change} />
      {!articles.length ? <PressEmpty reset={() => change(emptyPressFilters)} /> : <>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Link className="utility mr-auto" href={pressRoot + query}>기사 {summary.total}건 보기</Link>
          <button className="utility text-primary" onClick={() => window.print()}><Printer size={16} />인쇄 / PDF 저장</button>
          <button className="utility text-teal-800" disabled={busy} onClick={download}><FileSpreadsheet size={16} />{busy ? '준비 중…' : '엑셀 저장'}</button>
        </div>
        <article className="press-report space-y-4">
          <div className="rounded-2xl bg-accent-navy p-5 text-white">
            <h2 className="text-lg sm:text-xl">{pressReportTitle}</h2>
            <p className="text-sky-200 text-sm mt-1">{reportScope(filters)}</p>
            <dl className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-3 border-t border-white/20 pt-3" aria-live="polite">
              {[['보도 합계', summary.total], ['수영부', summary.team], ['동문', summary.alumni],
                ['주제', summary.topics], ['매체·기관', summary.media], ['보도자료', summary.releases]].map(([key, value]) =>
                <div key={key}><dt className="text-xs text-blue-100">{key}</dt><dd className="text-2xl font-bold">{value}</dd></div>
              )}
            </dl>
          </div>
          <section className="panel p-3 sm:p-5">
            <h3 className="text-lg text-accent-navy mb-2">연도별 보도량</h3>
            <table className="w-full text-center text-xs sm:text-sm">
              <caption className="sr-only">발행 연도별 기사 수와 매체 수</caption>
              <thead className="text-slate-600"><tr>
                <th className="text-left">연도</th><th className="w-1/4 sm:w-2/5">합계</th><th>수영부</th><th>동문</th><th>매체</th><th>자료</th>
              </tr></thead>
              <tbody>{years.map(y => <tr key={y.year} className="border-t">
                <th scope="row" className="text-left py-2">{y.year}</th>
                <td className="px-1 sm:px-3"><div className="flex items-center gap-1">
                  <div aria-hidden="true" className="h-2 flex-1 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-primary" style={{ width: y.total / peak * 100 + '%' }} />
                  </div>
                  <b className="text-primary w-6 text-right">{y.total}</b>
                </div></td>
                <td>{y.team}</td><td>{y.alumni}</td><td>{y.media}</td><td>{y.releases}</td>
              </tr>)}</tbody>
            </table>
            <p className="text-xs mt-2 text-slate-600">매체는 해당 연도에 기사를 낸 매체·기관 수이며, 자료는 학교·교육기관의 보도자료 수입니다.</p>
          </section>
          <section className="panel px-4 py-3 sm:px-5">
            <h3 className="text-lg text-accent-navy">주요 보도 주제</h3>
            <ol className="mt-2 divide-y">
              {highlights.map(g => <li key={g.id}>
                <Link className="flex gap-2 justify-between items-center py-2.5 text-sm hover:underline" href={topicPath(g.id) + query}>
                  <span><strong>{g.title}</strong>
                    <span className="block text-xs text-slate-600">{featured(g).outlet} · {featured(g).published}</span></span>
                  <b className="shrink-0 text-primary">{g.articles.length}건</b>
                </Link>
              </li>)}
            </ol>
          </section>
          <p className="text-xs text-slate-600 leading-relaxed">{pressSource}<br />{pressReportNote}</p>
        </article>
        <details className="panel px-4 print:hidden">
          <summary className="font-bold text-primary cursor-pointer py-4">매체·기관별 보도량 {media.length}곳</summary>
          <ul className="grid sm:grid-cols-2 gap-x-4 pb-3">
            {media.map(item => <li key={item.outlet}>
              <Link href={pressRoot + pressQuery({ ...filters, outlet: item.outlet })} className="min-h-11 flex gap-2 items-center justify-between border-t text-sm hover:text-primary">
                {item.outlet} <b>{item.total}건</b>
              </Link>
            </li>)}
          </ul>
        </details>
      </>}
    </>
  )
}

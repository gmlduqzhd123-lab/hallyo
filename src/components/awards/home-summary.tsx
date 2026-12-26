import Link from 'next/link'
import { ChevronRight, Medal } from 'lucide-react'
import { awards, isFinal, period, summarize } from '@/lib/awards'

const total = summarize(awards)
const medals = summarize(awards.filter(isFinal))

export function HomeAwards() {
  return (
    <section className="panel p-4 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 className="text-lg text-accent-navy flex items-center gap-2"><Medal size={20} className="text-primary" />역대 수상 실적</h2>
        <span className="text-xs text-slate-600">{period} 수록분</span>
      </div>
      <div className="grid sm:grid-cols-2 gap-2 mt-3">
        <Link href="/dashboard/awards" className="rounded-xl p-3 bg-sky-50 hover:bg-sky-100">
          <strong className="flex items-center justify-between text-primary">{total.meets}개 대회 · 수상 {total.total}건 <ChevronRight size={16} /></strong>
          <span className="text-sm">개인전 {total.individual} · 단체전 {total.team} · 특별상 {total.counts[3]}</span>
        </Link>
        <Link href="/dashboard/awards?scope=본선" className="rounded-xl p-3 bg-amber-50 hover:bg-amber-100">
          <strong className="flex items-center justify-between text-amber-900">전국소년체육대회 본선 {medals.total}건 <ChevronRight size={16} /></strong>
          <span className="text-sm">금 {medals.counts[0]} · 은 {medals.counts[1]} · 동 {medals.counts[2]}</span>
        </Link>
      </div>
      <div className="flex gap-2 flex-wrap mt-3">
        <Link href="/dashboard/news-articles" className="utility text-primary">기사로 보는 역사관</Link>
        <Link href="/dashboard/news-articles/stories#parents" className="utility text-primary">학부모 진학 안내</Link>
      </div>
    </section>
  )
}

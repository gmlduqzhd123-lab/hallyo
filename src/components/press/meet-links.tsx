import Link from 'next/link'
import { Newspaper } from 'lucide-react'
import { topics } from '@/data/press-topics'
import { topicPath, topicsForMeet } from '@/lib/press-meets'

export function PressMeetLinks({ year, title, compact = false }: {
  year: number; title: string; compact?: boolean
}) {
  const ids = topicsForMeet(year, title)
  if (!ids.length) return null
  return (
    <div className="flex flex-wrap gap-2 items-center">
      {ids.map(id => {
        const topic = topics.find(t => t.id === id)!
        const label = topic.category === '출전·선발' ? '출전 전망' : id === 21 ? '전남 종합 결과' : '경기 결과'
        return (
          <Link key={id} href={topicPath(id)} prefetch={false} aria-label={topic.title + ' 관련 보도'}
            className={compact ? 'inline-flex items-center gap-1.5 min-h-11 text-sm font-semibold text-primary hover:underline' : 'utility text-primary'}>
            <Newspaper size={15} />{label} 기사
          </Link>
        )
      })}
    </div>
  )
}

export function CompetitionCoverage({ date, title }: { date: string; title: string }) {
  const year = Number(date.slice(0, 4))
  const ids = topicsForMeet(year, title)
  if (!ids.length) return null
  const first = topics.find(t => t.id === ids[0])!
  return (
    <section className="mt-5 panel p-5 space-y-2">
      <h2 className="text-lg text-accent-navy">언론에 소개된 대회</h2>
      <p className="leading-relaxed text-sm">{first.summary}</p>
      {first.caution && <p className="text-amber-900 text-sm">{first.caution}</p>}
      <PressMeetLinks year={year} title={title} />
    </section>
  )
}

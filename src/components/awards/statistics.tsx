import { PressMeetLinks } from '@/components/press/meet-links'
import { ChevronDown } from 'lucide-react'
import { groupAwards, prizes, summarize, type Award, type Group } from '@/lib/awards'

const colors = ['bg-amber-400', 'bg-slate-400', 'bg-orange-600', 'bg-violet-600']

export function MedalSummary({ rows }: { rows: Award[] }) {
  const { counts, total, meets, individual, team } = summarize(rows)
  return (
    <div aria-live="polite" className="rounded-2xl bg-accent-navy p-4 sm:px-6 sm:py-5 text-white">
      <div className="flex items-baseline flex-wrap gap-x-4 gap-y-1">
        <strong className="text-xl sm:text-2xl">{meets}개 대회 · {total}건</strong>
        <span className="text-sm text-blue-100">개인전 {individual} · 단체전 {team} · 특별상 {counts[3]}</span>
      </div>
      <dl className="mt-4 grid grid-cols-4 border-t border-white/20 pt-3">
        {counts.map((value, index) => (
          <div key={index}>
            <dt className="text-xs sm:text-sm inline-flex gap-1.5 items-center text-blue-50">
              <span className={'size-2 rounded-full ' + colors[index]} />{index === 3 ? '특별상' : prizes[index]}
            </dt>
            <dd className="text-2xl sm:text-3xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export function Breakdown({ rows, by }: { rows: Award[]; by: Group }) {
  const groups = groupAwards(rows, by)
  const max = Math.max(...groups.map(g => g.total))
  return (
    <section className="panel px-4 sm:px-6">
      <div className="py-4 flex flex-wrap justify-between items-center gap-1">
        <h2 className="text-lg text-accent-navy">{by} 분포</h2>
        <span className="text-xs text-slate-600">항목을 열면 세부 내역이 표시됩니다.</span>
      </div>
      {groups.map(group => (
        <details key={group.label} className="border-t group">
          <summary className="cursor-pointer list-none py-3 grid grid-cols-[1fr_auto_auto] gap-y-1.5 gap-x-2 items-center">
            <strong className="text-sm sm:text-base">{group.label}</strong>
            <b className="text-primary">{group.total}건</b>
            <ChevronDown className="group-open:rotate-180 text-slate-500" size={17} />
            <div aria-hidden="true" className="flex h-2 rounded-full bg-slate-100 overflow-hidden col-span-3">
              {group.counts.map((n, i) => <span key={i} className={colors[i]} style={{ width: n * 100 / max + '%' }} />)}
            </div>
            <span className="text-xs text-slate-600 col-span-3">
              {by !== '대회별' && group.meets + '개 대회 · '}
              {group.counts.map((n, i) => n ? prizes[i] + ' ' + n + '건' : '').filter(Boolean).join(' · ')}
            </span>
          </summary>
          {by === '대회별' && <PressMeetLinks year={group.items[0].year} title={group.items[0].meet} />}
          <div className="rounded-xl bg-slate-50 px-3 mb-3 divide-y">
            {groupAwards(group.items, by === '연도별' ? '대회별' : '종목별', true).map(detail => (
              <div key={detail.label} className="py-2 text-sm flex flex-wrap justify-between gap-1">
                <div>{detail.label} · {detail.total}건
                  {by === '연도별' && <PressMeetLinks compact year={detail.items[0].year} title={detail.items[0].meet} />}
                </div>
                <span className="text-slate-600">{detail.counts.map((n, i) => n ? prizes[i] + ' ' + n + '건' : '').filter(Boolean).join(' · ')}</span>
              </div>
            ))}
          </div>
        </details>
      ))}
    </section>
  )
}

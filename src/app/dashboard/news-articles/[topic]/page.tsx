import Link from 'next/link'
import { RegisteredLink } from '@/components/press/registered-link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowUpRight, ChevronRight } from 'lucide-react'
import { awards, summarize } from '@/lib/awards'
import {
  archive, featured, issuer, pressPeriod, pressQuery, pressSource, readFilters, searchPress, type Article,
} from '@/lib/press'
import { pressRoot, topicPath, topicsForMeet } from '@/lib/press-meets'

function SourceLink({ article }: { article: Article }) {
  return (
    <a className="flex py-4 gap-3 items-center hover:text-primary" href={article.url} target="_blank" rel="noopener noreferrer">
      <div className="flex-1">
        <div className="flex flex-wrap gap-x-2 items-center text-xs text-slate-600 mb-1">
          <span>#{String(article.no).padStart(3, '0')}</span>
          <b className="text-primary">{article.outlet}</b>
          <time dateTime={article.published}>{article.published}</time>
          {article.url.startsWith('http:') && <span className="text-amber-900">HTTP 연결</span>}
        </div>
        <strong className="text-sm sm:text-base">{article.title}</strong>
        {article.releasePage && <p className="text-sm mt-1 text-teal-800">공식 보도자료 · {issuer(article)} · 원문 {article.releasePage}쪽</p>}
      </div>
      <ArrowUpRight size={18} className="text-primary" aria-label="새 창에서 원문 보기" />
    </a>
  )
}

function AwardLink({ id }: { id: number }) {
  const rows = awards.filter(a => topicsForMeet(a.year, a.meet).includes(id))
  if (!rows.length) return null
  const { total, individual, team, counts } = summarize(rows)
  const query = new URLSearchParams({ year: String(rows[0].year), meet: rows[0].meet })
  return (
    <Link href={'/dashboard/awards?' + query} className="panel flex items-center gap-2 p-4 hover:border-primary/50">
      <div className="flex-1">
        <h2 className="text-lg text-primary">수상 명세 · {total}건</h2>
        <p className="text-sm mt-1">개인전 {individual} · 단체전 {team} · 특별상 {counts[3]}</p>
        <p className="text-xs mt-2 text-slate-600">나명심 코치 수상 자료 기준 · 보도 건수와 별도로 집계합니다.</p>
      </div>
      <ChevronRight size={18} />
    </Link>
  )
}

function RelayResult() {
  return (
    <section className="panel p-5">
      <h2 className="text-lg text-accent-navy">여자초등부 종합 3위</h2>
      <p className="text-sm text-slate-600 mt-1">2026년 9월 3~7일 · 제주실내수영장</p>
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
        {[['출전 선수', '9명'], ['입상 선수', '5명'], ['학교 메달', '금 3 · 은 1'], ['계영 400m', '4분 18초 37']].map(([term, value]) =>
          <div key={term} className="bg-sky-50 rounded-xl p-3">
            <dt className="text-xs text-slate-600">{term}</dt><dd className="font-bold text-primary mt-1">{value}</dd>
          </div>
        )}
      </dl>
      <p className="text-sm mt-3 leading-relaxed">자유형 50m·100m와 계영에서 금메달을, 여자 유년부 접영 100m에서 은메달을 획득했습니다. 계영은 네 명이 한 팀으로 출전해 종전 대회 기록을 5초 이상 단축했습니다.</p>
      <p className="text-xs text-slate-600 mt-2">2026년 9월 11일 학교 보도자료 및 기사 모음 4·13쪽 기준 · 수상 명세 470건에는 포함되지 않습니다.</p>
      <Link href="/dashboard/hall-of-fame/coach" className="utility mt-3 text-primary">나명심 코치의 팀워크 이야기</Link>
    </section>
  )
}

type Props = {
  params: Promise<{ topic: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function PressTopicPage({ params, searchParams }: Props) {
  const { topic } = await params
  const group = archive.find(g => String(g.id) === topic)
  if (!group) notFound()
  const raw = await searchParams
  const filters = readFilters({ get: key => typeof raw[key] === 'string' ? raw[key] : null })
  const query = pressQuery(filters)
  const selected = searchPress(filters).find(g => g.id === group.id)
  const lead = selected && featured(selected)
  const other = selected?.articles.filter(a => a.no !== lead?.no) ?? []
  const pageStart = group.articles[0].page
  const pageEnd = group.articles[group.articles.length - 1].page
  return (
    <article className="space-y-4">
      <Link className="utility" href={pressRoot + query}><ArrowLeft size={16} />{query ? '검색 결과로' : '기사 모음으로'}</Link>
      <section className="rounded-2xl bg-accent-navy p-5 sm:p-7 text-white">
        <p className="text-sm font-bold text-sky-200">{pressPeriod(group.articles)}년 · {group.category} · 전체 {group.articles.length}건</p>
        <h1 className="mt-2 text-xl sm:text-3xl">{group.title}</h1>
        <p className="mt-3 text-sm sm:text-base leading-relaxed text-blue-50">{group.summary}</p>
      </section>
      {group.caution && <p className="bg-amber-50 rounded-xl text-amber-950 p-4 text-sm"><b>자료 확인 필요</b> · {group.caution}</p>}
      {group.id === 3 && <RelayResult />}
      <AwardLink id={group.id} />
      {selected?.articles.length !== group.articles.length &&
        <div className="flex items-center justify-between gap-2 text-sm">
          <span>검색 조건에 맞는 기사 {selected?.articles.length ?? 0}건</span>
          <Link className="utility text-primary" href={topicPath(group.id)}>이 주제 전체 보기</Link>
        </div>}
      {lead && (
        <section className="panel p-5 pb-1">
          <h2 className="text-lg text-accent-navy">대표 기사</h2>
          <SourceLink article={lead} />
          {other.length > 0 && <details className="border-t">
            <summary className="py-4 text-primary font-bold cursor-pointer">관련 기사 {other.length}건 더 보기</summary>
            <div className="divide-y">{other.map(a => <SourceLink key={a.no} article={a} />)}</div>
          </details>}
        </section>
      )}
      <RegisteredLink topic={group.id} />
      {group.related && <section className="panel p-5">
        <h2 className="text-lg text-accent-navy mb-2">함께 읽기</h2>
        <div className="divide-y">
          {group.related.map(id => {
            const item = archive.find(g => g.id === id)!
            return <Link key={id} className="flex items-center gap-2 py-3 text-sm hover:text-primary" href={topicPath(id)}>
              <strong className="flex-1">{pressPeriod(item.articles)}년 · {item.title}</strong>
              {item.articles.length}건<ChevronRight size={14} />
            </Link>
          })}
        </div>
      </section>}
      {group.category === '동문' || group.category === '학교·지역' || group.category === '후원·지원'
        ? <Link className="utility text-primary" href={pressRoot + '/stories'}>동문 이야기와 진학 안내</Link>
        : <Link className="utility text-primary" href="/dashboard/history">수영부 연혁</Link>}
      <div className="text-xs text-slate-600 leading-relaxed">
        <p>{pressSource} · {pageStart === pageEnd ? pageStart : pageStart + '~' + pageEnd}쪽</p>
        <p>개인 이름이 포함된 제목 등은 요약했습니다. 원문은 새 창에서 열립니다. HTTP 링크는 암호화되지 않습니다.</p>
        {group.articles.some(a => a.releasePage) && <p>학교·교육기관 보도자료에는 공공누리 제2유형이 적용됩니다. 출처를 표시해야 하며 상업적 이용은 금지됩니다.</p>}
      </div>
    </article>
  )
}

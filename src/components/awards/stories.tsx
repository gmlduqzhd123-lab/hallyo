import Link from 'next/link'
import { topicPath } from '@/lib/press-meets'
import { ArrowUpRight, ChevronRight, Medal } from 'lucide-react'

const reports = [
  { date: '2026. 9. 11.', outlet: '호남교육신문', title: '네 선수가 함께 쓴 여자초등부 계영 대회 신기록',
    url: 'https://m.ihopenews.com/news/articleView.html?idxno=256422' },
  { date: '2024. 4. 18.', outlet: '호남교육신문', title: '동계 훈련을 거쳐 제주한라배까지, 짧아진 개인 기록',
    url: 'https://www.ihopenews.com/news/articleView.html?idxno=235021' },
  { date: '2016. 6. 13.', outlet: '프라임경제', title: '제45회 전국소년체육대회 접영과 자유형 개인전 메달 네 개',
    url: 'https://www.newsprime.co.kr/news/article/?no=339917' },
]

export function CoachPress() {
  return (
    <section className="panel px-5 py-4">
      <h2 className="text-lg text-accent-navy">언론에 소개된 지도 사례</h2>
      <p className="text-xs text-slate-600 mt-1 mb-2">실적 자료 1쪽의 보도 내용을 요약했습니다. 기사 원문은 새 창에서 열립니다.</p>
      <div className="divide-y">
        {reports.map(r => <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer"
          className="py-3 flex gap-3 justify-between items-center hover:text-primary">
          <span><span className="text-slate-600 text-xs block">{r.outlet} · {r.date}</span>
            <strong className="text-sm">{r.title}</strong></span>
          <ArrowUpRight className="text-primary shrink-0" size={18} />
        </a>)}
      </div>
    </section>
  )
}

export function CoachLink() {
  return (
    <Link href="/dashboard/hall-of-fame/coach" className="flex items-center gap-4 p-5 rounded-2xl bg-accent-navy text-white hover:bg-primary">
      <Medal size={32} className="text-amber-300 shrink-0" />
      <span className="flex-1">
        <span className="block text-sm text-blue-100">지도자 명예의 전당</span>
        <strong className="text-xl">나명심 코치</strong>
        <span className="block text-sm mt-1">2001년 선임부터 졸업생의 올림픽 국가대표 선발까지</span>
      </span>
      <ChevronRight className="shrink-0" />
    </Link>
  )
}

const highlights = [
  { year: 2025, label: '단체전', title: '같은 네 선수, 두 종목 우승',
    detail: '제32회 전라남도교육감기 여자초등부에서 한 팀이 계영 400m와 혼계영 200m를 모두 우승했습니다.' },
  { year: 2026, label: '특별상', title: '두 번의 우승과 최우수선수상',
    detail: '제33회 전남광주통합특별시교육감기에서 평영 100m와 자유형 200m를 우승한 선수가 전문A 여자 부문 최우수선수로 선정됐습니다.' },
]

export function TeamHonors() {
  return (
    <section>
      <h2 className="text-xl text-accent-navy mb-3">단체전과 특별상</h2>
      <div className="grid lg:grid-cols-2 gap-3">
        {highlights.map(h => (
          <Link key={h.year} href={'/dashboard/awards?year=' + h.year} className="panel p-5 hover:border-primary/50">
            <span className="text-sm text-primary font-bold">{h.year}년 · {h.label} <ChevronRight className="inline" size={16} /></span>
            <h3 className="mt-2 text-lg">{h.title}</h3>
            <p className="text-sm mt-2 leading-relaxed text-slate-600">{h.detail}</p>
          </Link>
        ))}
      </div>
    </section>
  )
}

const milestones = [
  [2026, '제55회 전국소년체육대회 자유형 200m 은메달, 100m 동메달'],
  [2026, '제51회 학생종합체육대회 단체전 4종목에서 1위 세 번, 2위 한 번'],
  [2025, '전라남도교육감기 여자초등부 계영 400m와 혼계영 200m 동반 우승'],
  [2015, '제44회 전국소년체육대회 접영 50m·100m 은메달, 자유형 50m 동메달'],
  [2014, '제43회 전국소년체육대회 4학년 이하부 접영 50m 남자 2위, 여자 3위'],
] as const

export function AwardHistory() {
  return (
    <section className="panel p-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-lg text-accent-navy">수상 명세로 보는 주요 연혁</h2>
        <Link href="/dashboard/awards" className="utility text-primary">전체 실적 보기</Link>
      </div>
      <ul className="divide-y mt-2">
        {milestones.map(([year, text]) => (
          <li key={text}>
            <Link href={'/dashboard/awards?year=' + year} className="py-3 flex gap-3 items-baseline text-sm hover:underline">
              <b className="text-primary">{year}</b><span className="flex-1">{text}</span><ChevronRight size={14} />
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-xs text-slate-600">대회 날짜가 없는 명세는 연도만 표시합니다.</p>
    </section>
  )
}

export function HistoryDetail({ date, title }: { date: string; title: string }) {
  const year = date.slice(0, 4)
  if (year === '2001' && title.includes('나명심')) {
    return <Link className="inline-block text-sm pt-3 text-primary underline" href="/dashboard/hall-of-fame/coach">지도 사례 보기</Link>
  }
  if (year === '2016' && title.includes('대표') && title.includes('선발')) {
    return <Link className="block mt-3 text-sm text-amber-900 underline" href={topicPath(34)}>
      기사별 선발 인원 표기가 7명과 8명으로 달라 확인이 필요합니다.
    </Link>
  }
  if (year === '2016' && title.includes('제45회')) {
    return <Link className="block mt-3 text-sm text-primary underline" href={topicPath(33)}>
      개인전 은 2개·동 2개와 혼계영 은 1개 · 메달 5개 관련 보도 보기
    </Link>
  }
  const note = year === '2013' && date.endsWith('05-25') && title.includes('메달') ? '배영 50m 은메달(5월 25일)과 100m 동메달(5월 27일)' :
    year === '2015' && title.includes('동아수영') ? '여자 계영 400m, 남자 혼계영 400m 우승' :
    year === '2024' && title.includes('최초 금') ? '여자 유년부 자유형 100m 금메달과 50m 은메달' :
    year === '2025' && title.includes('제54회') ? '자유형 50m와 100m에서 각각 은메달' : ''
  return note ? <Link className="block text-sm pt-3 text-primary hover:underline" href={'/dashboard/awards?year=' + year}>
    수상 명세 · {note} <ChevronRight size={14} className="inline" />
  </Link> : null
}

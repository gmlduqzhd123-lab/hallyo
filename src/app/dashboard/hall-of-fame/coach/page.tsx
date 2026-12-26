import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { CoachPress } from '@/components/awards/stories'
import { awards, isFinal, period, source, summarize } from '@/lib/awards'

export default function CoachPage() {
  const finals = summarize(awards.filter(isFinal))
  const all = summarize(awards)
  return (
    <article className="max-w-4xl mx-auto space-y-5">
      <Link href="/dashboard/hall-of-fame" className="utility"><ArrowLeft size={16} />명예의 전당</Link>
      <section className="rounded-2xl bg-accent-navy p-6 sm:p-8 text-white">
        <p className="text-amber-300 font-bold">지도자 명예의 전당</p>
        <h1 className="text-3xl sm:text-4xl mt-2">나명심 코치</h1>
        <p className="text-blue-100 mt-2">여수한려초등학교 수영부 · 2001년 선임</p>
        <div className="mt-6 border-t border-white/25 pt-4">
          <p className="text-sm">{period} 수록 실적</p>
          <Link href="/dashboard/awards" className="mt-1 inline-flex items-center gap-2 font-bold text-xl hover:underline">
            {all.meets}개 대회 수상 {all.total}건 <ArrowRight size={18} />
          </Link>
        </div>
      </section>
      <Link href="/dashboard/awards?scope=본선" className="panel p-5 block hover:border-primary/50">
        <span className="text-sm font-bold text-primary">전국소년체육대회 본선 · {finals.meets}개 대회</span>
        <h2 className="mt-2 text-xl">개인전 {finals.total}회 입상</h2>
        <p className="mt-1">금메달 {finals.counts[0]}개 · 은메달 {finals.counts[1]}개 · 동메달 {finals.counts[2]}개</p>
        <p className="text-sm mt-2 text-slate-600">2013년 배영 첫 입상에 이어 2024년 여자 유년부 자유형 100m에서 학교 첫 소년체전 금메달을 획득했습니다.</p>
      </Link>
      <section className="space-y-3">
        <h2 className="text-xl text-accent-navy">지도 사례로 보는 훈련과 팀워크</h2>
        <div className="grid lg:grid-cols-2 gap-3">
          <div className="panel p-5">
            <h3 className="text-lg">동계 훈련이 끝난 뒤</h3>
            <p className="text-sm text-slate-700 leading-relaxed mt-2">2024년 4월 제주한라배 당시 나 코치는 겨울 훈련 이후 선수들의 개인 기록이 꾸준히 단축됐다고 설명했습니다. 제주한라배에 출전했던 선수는 이어 열린 소년체전에서 자유형 100m 1위와 50m 2위에 올랐습니다.</p>
          </div>
          <div className="panel p-5">
            <h3 className="text-lg">서로를 믿고 맡은 구간에 집중하기</h3>
            <p className="text-sm text-slate-700 leading-relaxed mt-2">2026년 제75회 회장배 전국수영대회 여자초등부 계영 400m에서 네 선수가 4분 18초 37로 대회 신기록을 세웠습니다. 나 코치는 이 기록의 비결로 동료에 대한 신뢰와 각 구간에서의 집중력을 꼽았습니다.</p>
            <p className="mt-2 text-xs text-slate-600">보도 사례로 소개하며 수상 명세 470건에는 포함하지 않습니다.</p>
            <Link href="/dashboard/news-articles/3" className="utility mt-2 text-primary">회장배 보도 10건 보기</Link>
          </div>
        </div>
      </section>
      <section id="alumni" className="panel p-5 sm:p-6">
        <h2 className="text-xl text-accent-navy">초등부 접영 은메달에서 올림픽 국가대표까지</h2>
        <p className="text-sm text-slate-700 leading-relaxed mt-2">전국소년체육대회 접영 50m에서 두 번 은메달을 딴 졸업생은 두 대회 사이에 결승 기록을 2.29초 단축했습니다. 2024년에는 파리 올림픽 수영 국가대표로 선발됐습니다.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/dashboard/awards?year=2014&scope=본선" className="utility text-primary">2014년 4학년 이하부 · 30초 52</Link>
          <Link href="/dashboard/awards?year=2016&scope=본선" className="utility text-primary">2016년 초등부 · 28초 23</Link>
        </div>
      </section>
      <Link href="/dashboard/news-articles/stories" className="utility text-primary">동문 이야기와 진학 안내</Link>
      <CoachPress />
      <p className="text-xs text-slate-600">{source} · 1~4쪽 및 수상 명세 · <Link href="/dashboard/history" className="underline">수영부 연혁</Link></p>
    </article>
  )
}

import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { pressRoot, topicPath } from '@/lib/press-meets'
import { topics } from '@/data/press-topics'

const pressHistory = [
  [2026, '회장배 여자초등부 종합 3위와 계영 400m 대회 신기록', 3],
  [2025, '여수충무고 수영부 창단식에 학생과 학부모가 함께하다', 15],
  [2019, '제21회 여수교육장배 수영대회 종합우승', 29],
  [2017, '한려초·문수중 수영팀, 대한체육회 육성 지원 대상으로 선정', 32],
  [2013, '여수 국제규격 수영장 건립 논의와 학교 훈련 환경', 40],
  [2007, '초대 감독 인터뷰로 돌아보는 1994년 창단 당시의 모습', 49],
] as const

export function PressHistory() {
  return (
    <section className="panel p-5">
      <div className="flex items-center flex-wrap gap-2 justify-between">
        <h2 className="text-lg text-accent-navy">기사로 보는 수영부의 발자취</h2>
        <Link href={pressRoot} className="utility text-primary">보도 기사 모음</Link>
      </div>
      <p className="text-xs text-slate-600 mt-1">기사 발행 연도를 기준으로 정리했습니다.</p>
      <ul className="divide-y mt-2">
        {pressHistory.map(([year, label, id]) => (
          <li key={id}>
            <Link href={topicPath(id)} className="flex items-center gap-3 py-3 text-sm hover:underline">
              <strong className="text-teal-800">{year}</strong><span className="flex-1">{label}</span><ChevronRight size={16} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function DistanceNote({ achievement }: { achievement: string }) {
  if (!/제\s*98회\s*동아수영/.test(achievement)) return null
  return (
    <Link href={topicPath(7)} className="block rounded-xl bg-amber-50 text-amber-950 p-3 text-sm mb-3">
      {topics.find(t => t.id === 7)?.caution} <span className="underline">관련 보도 보기</span>
    </Link>
  )
}

export function AlumniLink() {
  return (
    <Link href={pressRoot + '/stories'} className="panel px-5 py-4 flex gap-2 justify-between items-center hover:border-primary/50">
      <div>
        <h2 className="text-lg text-accent-navy">동문 명예의 전당</h2>
        <p className="text-sm text-slate-600 mt-1">첫 훈련에서 올림픽까지, 종목을 바꾼 도전과 자매의 성장 이야기</p>
      </div>
      <ChevronRight className="text-primary shrink-0" />
    </Link>
  )
}

import Link from 'next/link'
import { GraduationCap, Swords, Target, Video, History, Newspaper, Trophy, Code2, ChevronRight } from 'lucide-react'
import { QuickLinks } from '@/components/dashboard/quick-links'
import { HomeAwards } from '@/components/awards/home-summary'
import { HomeUpdates } from '@/components/dashboard/home-updates'

const more = [
  { name: '라이벌 비교', desc: '같은 학년 전국 선수와 기록 비교', icon: Swords, href: '/dashboard/rival-comparison' },
  { name: '순위 시뮬레이터', desc: '내 기록이면 전국 몇 위일까?', icon: Target, href: '/dashboard/rank-simulator' },
  { name: '수영 관련 영상', desc: '영법별 훈련 영상 모음', icon: Video, href: '/dashboard/videos' },
  { name: '수영부 연혁', desc: '한려초 수영부가 걸어온 길', icon: History, href: '/dashboard/history' },
  { name: '동문과 진학', desc: '선배들의 이야기와 입부·진학 안내', icon: GraduationCap, href: '/dashboard/news-articles/stories' },
  { name: '보도 기사', desc: '55개 주제와 연도별 보도 통계', icon: Newspaper, href: '/dashboard/news-articles' },
  { name: '명예의 전당', desc: '빛나는 수상 기록', icon: Trophy, href: '/dashboard/hall-of-fame' },
  { name: '개발 일지', desc: '이 앱을 만든 사람들', icon: Code2, href: '/dashboard/developers' },
]

export default function ExplorePage() {
  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <section className="rounded-2xl bg-primary text-white p-5 sm:p-7">
        <h1 className="text-xl sm:text-3xl">여수한려초등학교 수영부</h1>
        <p className="mt-2 text-sm text-blue-50">비회원 둘러보기 · 활동 사진과 훈련 일정은 승인된 회원에게 공개됩니다.</p>
        <Link href="/signup" className="inline-block pt-3 underline underline-offset-4 text-sm font-semibold">회원가입</Link>
      </section>
      <QuickLinks guest />
      <HomeUpdates guest />
      <HomeAwards />
      <h2 className="text-lg text-accent-navy">더 둘러보기</h2>
      <div className="grid sm:grid-cols-2 gap-3">
        {more.map(({name, desc, icon: Icon, href}) => (
          <Link key={href} href={href} className="panel flex items-center gap-4 px-4 py-3 hover:border-primary/50">
            <Icon className="text-primary shrink-0" size={21} />
            <span className="flex-1"><strong>{name}</strong><span className="block text-sm text-slate-600">{desc}</span></span>
            <ChevronRight size={17} />
          </Link>
        ))}
      </div>
    </div>
  )
}

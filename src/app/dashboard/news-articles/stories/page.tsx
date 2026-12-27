import { MentoringStory } from '@/components/program/history'
import Link from 'next/link'
import { ArrowRight, ChevronRight, GraduationCap } from 'lucide-react'
import { pressSource, archive, pressPeriod } from '@/lib/press'
import { pressRoot, topicPath } from '@/lib/press-meets'

function ReadMore({ ids }: { ids: number[] }) {
  return (
    <div className="divide-y mt-3">
      {ids.map(id => {
        const group = archive.find(g => g.id === id)!
        return <Link className="flex items-center gap-2 min-h-11 py-2 text-sm text-primary font-semibold hover:underline" key={id} href={topicPath(id)}>
          <span className="flex-1">{pressPeriod(group.articles)}년 · {group.title}</span>
          <span className="text-xs shrink-0">{group.articles.length}건</span><ChevronRight size={15} />
        </Link>
      })}
    </div>
  )
}

export default function AlumniStories() {
  return (
    <article className="space-y-5">
      <section className="bg-accent-navy text-white p-5 sm:p-7 rounded-2xl">
        <p className="text-sky-200 text-sm font-bold">동문 관련 기사 23건 · 6개 주제</p>
        <h1 className="text-2xl sm:text-3xl mt-2">동문 명예의 전당</h1>
        <p className="mt-2 text-blue-50">한려초 수영장에서 시작해 서로 다른 길을 걸어간 선배들을 만나보세요.</p>
        <Link className="mt-4 utility text-primary" href="#parents">학부모 진학 안내 <ArrowRight size={15} /></Link>
      </section>
      <MentoringStory />
      <section className="panel p-5 sm:p-6">
        <h2 className="text-xl text-accent-navy">첫 수영 수업에서 파리 올림픽까지</h2>
        <p className="text-sm leading-relaxed mt-3">한려초 1학년 때 수영을 시작한 선배는 소년체전 접영 50m에서 두 차례 은메달을 땄습니다. 문수중에서 훈련을 이어갔고, 충무고 재학 시절 인터뷰에서 국가대표가 되기까지의 과정을 직접 소개했습니다. 2024년에는 파리 올림픽 대표로 선발됐습니다.</p>
        <Link className="utility mt-3 text-primary" href="/dashboard/hall-of-fame/coach#alumni">접영 기록 2.29초를 줄인 과정</Link>
        <ReadMore ids={[53, 52, 51, 50]} />
      </section>
      <div className="grid lg:grid-cols-2 gap-4">
        <section className="panel p-5">
          <h2 className="text-lg text-accent-navy">수영장에서 바다로</h2>
          <p className="text-sm leading-relaxed mt-2">6학년까지 수영선수로 활동한 동문이 요트에 도전했습니다. 인터뷰에서 초등학교 시절과 새로운 종목에서 이뤄보고 싶은 목표를 들려줍니다.</p>
          <ReadMore ids={[54]} />
        </section>
        <section className="panel p-5">
          <h2 className="text-lg text-accent-navy">함께 수영을 배우기 시작한 자매</h2>
          <p className="text-sm leading-relaxed mt-2">한려초 3학년 때 함께 수영을 시작한 쌍둥이 자매는 동아수영대회와 전국체전 무대까지 나란히 올랐습니다. 두 선수가 함께 성장한 과정을 소개합니다.</p>
          <ReadMore ids={[55]} />
        </section>
      </div>
      <section id="parents" className="panel p-5 sm:p-6 space-y-4">
        <h2 className="flex items-center gap-2 text-xl text-accent-navy"><GraduationCap aria-hidden />학부모 진학 안내</h2>
        <p className="text-sm leading-relaxed">지역에서 고등학교까지 훈련을 이어갈 수 있는지 고민했던 2010년 이후, 2025년 여수충무고에 수영부가 생겼습니다. 기사에 소개된 여수 지역 수영부 운영 사례입니다.</p>
        <ol className="grid sm:grid-cols-3 gap-2">
          {['여수한려초등학교', '여수문수중학교', '여수충무고등학교'].map((school, i) =>
            <li key={school} className="p-3 bg-sky-50 rounded-xl text-primary">
              <span className="text-xs">{['초등', '중등', '고등'][i]}</span>
              <strong className="block mt-1">{school}</strong>
            </li>)}
        </ol>
        <p className="text-sm font-semibold text-teal-900">학교별 모집과 선발 절차가 달라 자동으로 진학이 보장되지는 않습니다. 해당 연도 학교 공지나 담당 교사를 통해 확인해 주세요.</p>
        <details className="rounded-xl border px-4">
          <summary className="font-bold py-3 cursor-pointer">진학 상담 때 확인할 내용</summary>
          <ul className="text-sm list-disc pl-5 pb-4 leading-relaxed space-y-2">
            <li>희망 학교의 수영부 운영 여부, 모집 학년과 선발 일정</li>
            <li>지원 자격, 대회 실적 인정 기간, 기록 증명서 등 제출 서류</li>
            <li>훈련 장소와 이동, 수업 참여, 대회 출전 및 비용 지원 범위</li>
          </ul>
        </details>
        <ReadMore ids={[48, 9, 15]} />
      </section>
      <section className="panel p-5">
        <h2 className="text-lg text-accent-navy">지역과 함께한 훈련과 후원</h2>
        <p className="text-sm text-slate-600 mt-2">학교운동부 육성 사업부터 훈련 물품 지원까지, 보도 당시의 활동을 소개합니다.</p>
        <ReadMore ids={[31, 32, 5, 2]} />
      </section>
      <div className="flex flex-wrap gap-2">
        <Link href="/dashboard/hall-of-fame" className="utility text-primary">명예의 전당</Link>
        <Link href={pressRoot + '?category=동문'} className="utility text-primary">동문 기사 모음</Link>
      </div>
      <p className="text-xs text-slate-600">{pressSource} · 진학과 지역 활동 12~23, 34~35, 41쪽 · 동문 42~44쪽</p>
    </article>
  )
}

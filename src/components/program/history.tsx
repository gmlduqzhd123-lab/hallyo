import Link from 'next/link'
import { awards, distances, groupAwards, isFinal, strokeOf, strokes, type Award } from '@/lib/awards'
import { Counts2026 } from './season'

function Bars({ rows, max }: { rows: [string, number][]; max: number }) {
  return <ul className="space-y-2">
    {rows.map(([label, count]) => <li className="flex items-center text-sm gap-3" key={label}>
      <span className="w-24 shrink-0 text-slate-600">{label}</span>
      <span className="grow bg-slate-100 rounded-full h-3">
        <span className="block rounded-full bg-primary h-3" style={{ width: 100 * count / max + '%' }} />
      </span>
      <strong className="w-10 text-right text-primary">{count}</strong>
    </li>)}
  </ul>
}

export function TeamHistory() {
  return <section className="panel p-5 space-y-4 text-sm">
    <h2 className="text-lg text-accent-navy">수영부와 함께한 학생들</h2>
    <Bars rows={[[ '2024년 3월', 13 ], ['2025년 3월', 17], ['2026년 3월', 19], ['2026년 11월', 21]]} max={21} />
    <p className="text-xs text-slate-500">단위는 명입니다. 연간 계획과 11월 활동 계획에 기록된 당시 인원입니다.</p>
    <div className="rounded-xl bg-sky-50 p-4 space-y-1 text-primary">
      <h3>2026년 9월 · 회장배 대회 신기록</h3>
      <p className="text-xl">여자초등부 계영 400m · 04:18.37</p>
      <Link href="/dashboard/news-articles/3" className="underline">관련 보도 보기</Link>
    </div>
    <Link href="/dashboard/news-articles/stories#mentoring" className="block text-primary underline">2026년 11월 · 국가대표 선배와 함께한 사흘</Link>
    <p className="text-xs text-slate-500">수영부 활동 기록 7·9·12쪽</p>
  </section>
}

export function AwardGrid({ rows }: { rows: Award[] }) {
  const finals = groupAwards(awards.filter(isFinal), '연도별').reverse()
  return <details className="panel p-4 space-y-4 text-sm">
    <summary className="cursor-pointer text-base text-primary">영법과 거리별 입상 · 전국소년체전 추이</summary>
    <table className="w-full table-fixed text-center text-xs sm:text-sm">
      <caption className="text-left mb-2 text-slate-600">선택한 조건의 입상 건수 · 특별상 제외</caption>
      <thead><tr><th className="text-left w-[26%]">종목</th>{distances.map(d => <th key={d}>{d}</th>)}<th>합계</th></tr></thead>
      <tbody>{strokes.filter(s => s !== '특별상').map(s => {
        const items = rows.filter(r => strokeOf(r) === s)
        return <tr key={s} className="border-t"><th className="text-left py-2">{s}</th>
          {distances.map(d => {
            const n = items.filter(a => a.event.split(' ')[1] === d).length
            return <td key={d} className={n ? 'text-primary bg-sky-50' : 'text-slate-400'}>{n || '–'}</td>
          })}<td>{items.length}</td></tr>
      })}</tbody>
    </table>
    <h3 className="text-accent-navy">전국소년체전 본선 개인전 · 전체 수록 연도</h3>
    <Bars rows={finals.map(g => [g.label + ' (건)', g.total])} max={Math.max(...finals.map(g => g.total))} />
    <p className="text-xs text-slate-500">학교 명의 입상이 확인된 7개 대회의 17건입니다. 선발전과 시도 선발팀은 제외했습니다.</p>
    <Counts2026 />
    <p className="text-xs text-slate-500">수영부 활동 기록 4~8·16~17쪽 · 공식 결승 69건과 학교 공문 401건 기준</p>
  </details>
}

export const mentoring = [
  '몸의 균형과 호흡 · 유선형 자세와 발차기에서 강점 찾기',
  '출발과 턴 · 주종목 시범과 페이스 조절, 긴장 다루기',
  '학습과 훈련의 균형 · 시간 관리와 실천 계획 세우기',
]

export function MentoringStory() {
  return <section id="mentoring" className="panel p-5 sm:p-6 space-y-3 text-sm">
    <h2 className="text-xl text-accent-navy">국가대표 선배와 함께한 사흘</h2>
    <p className="text-slate-600">2026년 11월 · 하루 5차시씩 총 15차시로 계획했습니다.</p>
    <ol className="space-y-2">{mentoring.map((item, i) => <li key={item} className="flex gap-3">
      <strong className="text-primary shrink-0">{i + 1}일차</strong><span>{item}</span>
    </li>)}</ol>
    <h3 className="text-base text-accent-navy pt-2">지역 연계 육성 계획</h3>
    <p>여수한려초등학교 → 여수문수중학교 → 여수충무고등학교</p>
    <p className="text-xs text-slate-500">학교 간 협의안에 담긴 진로 예시입니다. 진학 요건은 각 학교에 확인하세요. · 수영부 활동 기록 12~13쪽</p>
    <RecruitGuide />
  </section>
}

export function RecruitGuide() {
  return <div className="rounded-xl bg-sky-50 text-accent-navy p-4 space-y-2 text-sm leading-relaxed" id="joining">
    <h3 className="text-base">수영부 입부 안내</h3>
    <p>2026년 7월 안내 기준으로 본교 1~5학년 남녀 학생이 지원할 수 있었습니다. 기초 수영 능력과 훈련 참여 태도, 친구를 배려하는 마음과 학업을 병행하려는 의지를 함께 살핍니다.</p>
    <p>지원 → 개인별 입부 테스트 → 기초반·선수반 편성</p>
    <p className="text-xs text-slate-600">테스트 기간은 개인별로 다릅니다. 현재 모집 기간과 대상은 학교의 최신 안내를 확인하세요. · 활동 기록 9쪽</p>
  </div>
}

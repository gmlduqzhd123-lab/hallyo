import Link from 'next/link'
import { Medal, Trophy } from 'lucide-react'
import { findResult, planned2026, reportMedals, school2026, season } from '@/lib/program/season'
import type { Schedule } from '@/types/database'

export function Counts2026() {
  return <section className="space-y-2 text-sm break-keep leading-relaxed">
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="rounded-xl bg-sky-50 p-3 text-primary">
        <strong className="text-base">학교 명의 수상 {school2026.total}건</strong>
        <p>통합표 3개 대회 · 개인전 57건, 단체전 4건, 특별상 1건</p>
      </div>
      <div className="rounded-xl bg-teal-50 p-3 text-teal-900">
        <strong className="text-base">지도사례 보고서 메달 {reportMedals.reduce((a, b) => a + b)}개</strong>
        <p>4~9월 선발전 포함 8개 대회 · 금 {reportMedals[0]} · 은 {reportMedals[1]} · 동 {reportMedals[2]}</p>
      </div>
    </div>
    <p className="text-slate-600">전국소년체전과 교육감기가 양쪽에 있어 두 수치를 더하지 않습니다. 교육감기는 학교 개인전 33건에 특별상을 포함하면 34건, 여수 대표 단체전 4건을 포함하면 메달 37개입니다.</p>
  </section>
}

type Meet = Pick<Schedule, 'title' | 'date' | 'id'>

export function SeasonResults({ meets, onRegister, member }: {
  meets: Meet[]; onRegister?: (title: string) => void; member: boolean
}) {
  return <details className="panel p-4 sm:p-5">
    <summary className="cursor-pointer text-accent-navy">
      <span className="inline-flex items-center gap-2 align-middle"><Medal size={19} className="text-primary" />2026년 대회별 성과와 집계 기준</span>
    </summary>
    <div className="mt-4"><Counts2026 /></div>
    <div className="mt-3 text-sm space-y-1 text-slate-600">
      <p>학교 참가계획 6건 · 출전 예정 연인원 {planned2026}명 (중복 포함)</p>
      <p>경기결과 대조표 7개 대회 · 개인전 97건과 단체전 출전 이력 25건입니다. 단체전은 팀으로 묶으면 8경기입니다.</p>
    </div>
    <ul className="mt-3 text-sm divide-y">
      {season.map(row => {
        const registered = meets.find(m => findResult(m) === row)
        return <li key={row.name} className="py-3 flex flex-wrap gap-2 items-center justify-between break-keep">
          <div className="min-w-0">
            <div className="text-accent-navy">{row.month}월 · {registered && member
              ? <Link className="text-primary underline underline-offset-4" href={'/dashboard/competitions/' + registered.id}>{row.name}</Link>
              : row.name}</div>
            <p className="text-slate-600 mt-1">{row.detail}</p>
            {row.record && <p className="text-primary mt-1">대회 신기록 · {row.record}</p>}
            {row.pending && !registered && <p className="text-amber-800 mt-1">정확한 일자와 경기장 확인 필요</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {row.medals && <span className="bg-slate-50 rounded-xl px-3 py-2">금 {row.medals[0]} · 은 {row.medals[1]} · 동 {row.medals[2]}</span>}
            {row.pending && !registered && onRegister && <button className="utility text-primary" onClick={() => onRegister(row.name)}>일정 등록</button>}
          </div>
        </li>
      })}
    </ul>
    <p className="text-xs text-slate-500 mt-2">수영부 활동 기록 6~8쪽 · 지도사례 보고서는 4~9월 대회만 집계합니다. 예선 순위는 입상에서 제외합니다.</p>
  </details>
}

export function MeetHighlight({ meet }: { meet: Meet }) {
  const result = findResult(meet)
  if (!result) return null
  return <section className="panel p-5 space-y-2 break-keep">
    <h2 className="flex gap-2 items-center text-lg text-accent-navy"><Trophy size={20} className="text-amber-500" />대회 성과</h2>
    {result.record && <p className="text-primary">대회 신기록 · {result.record}</p>}
    <p className="text-sm">{result.detail}</p>
    <p className="text-sm text-slate-600">{result.medals && '금 ' + result.medals[0] + ' · 은 ' + result.medals[1] + ' · 동 ' + result.medals[2] + ' / '}수영부 활동 기록 6~8쪽</p>
  </section>
}

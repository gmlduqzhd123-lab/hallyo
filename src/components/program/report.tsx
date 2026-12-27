import { useState } from 'react'
import { Printer } from 'lucide-react'
import { groupRaceResults, isRelay, normalizeEventName } from '@/lib/record-import'
import { summarize, awards } from '@/lib/awards'
import { type Entry, type Reference, yearMetrics } from '@/lib/program/journal'
import { findResult, planned2026, podium, schoolYear, season, todayKorea } from '@/lib/program/season'
import { formatTimeSeconds } from '@/utils/time'
import { Counts2026 } from './season'

export function AnnualReport({ data, entries, mode, locked }: {
  data: Reference; entries: Entry[]; mode: string; locked: boolean
}) {
  const initialYear = schoolYear(todayKorea())
  const [year, setYear] = useState(initialYear)
  const [person, setPerson] = useState('')
  const meets = data.schedules.filter(s => s.type === 'competition' && schoolYear(s.date) === year).reverse()
  const activities = entries.filter(e => schoolYear(e.date) === year).sort((a, b) => b.date.localeCompare(a.date))
  const logs = yearMetrics(entries, year)
  const records = data.records.filter(r => schoolYear(r.record_date) === year)
  const personal = records.filter(r => r.athlete_id === person && !isRelay(r.event_name) && Number(r.record_time) > 0)
    .sort((a, b) => a.record_date.localeCompare(b.record_date))
  const safety = activities.filter(e => e.kind === 'safety' && e.values.status === '실시')
  const steps = activities.filter(r => r.kind === 'step' && r.athlete === person)
  const group = (r: Reference['records'][number]) => normalizeEventName(r.event_name) + ' · ' + (r.match_type || '미구분')
  const events = Array.from(new Set(personal.map(group)))
  const athlete = data.athletes.find(p => p.id === person)
  const school = summarize(awards.filter(a => a.year === year))
  const races = groupRaceResults(records)
  const stats = podium(records)
  const years = [...new Set([initialYear, 2026, ...entries.map(e => schoolYear(e.date)), ...data.schedules.map(s => schoolYear(s.date)),
    ...data.records.map(r => schoolYear(r.record_date)), ...awards.map(a => a.year)])].sort((a, b) => b - a)

  return <div className="space-y-4">
    <div className="panel p-4 flex flex-wrap gap-3 items-end print:hidden">
      <label>학년도<select aria-label="학년도" value={year} onChange={e => setYear(Number(e.target.value))}>
        {years.map(y => <option key={y} value={y}>{y}학년도</option>)}
      </select></label>
      <label className="grow">보고서 범위<select aria-label="보고서 범위" value={person} onChange={e => setPerson(e.target.value)}>
        <option value="">수영부 전체 · 익명 집계</option>
        {data.athletes.map(p => <option key={p.id} value={p.id}>{p.name} · 개인 성장</option>)}
      </select></label>
      <button className="utility text-primary" onClick={() => window.print()}><Printer size={17} />인쇄·PDF 저장</button>
    </div>
    <article className="program-report panel p-5 sm:p-7 space-y-5 leading-relaxed text-sm">
      <div className="border-b-2 border-primary pb-4">
        <p className="text-primary">여수한려초등학교 수영부 · {year}학년도</p>
        <h1 className="text-2xl mt-1 text-accent-navy">{athlete ? athlete.name + ' 개인 성장 보고서' : '연간 활동 보고서'}</h1>
        <p className="text-xs mt-2 text-slate-600">{year}. 3. 1. ~ {year + 1}. 2월 말 · {todayKorea()} 작성 · {mode}</p>
      </div>
      {athlete ? <>
        <h2>개인전 기록 변화</h2>
        {events.length ? <table>
          <thead><tr><th>종목·구분</th><th>첫 기록</th><th>최고</th><th>최근</th></tr></thead>
          <tbody>{events.map(event => {
            const rows = personal.filter(r => group(r) === event)
            return <tr key={event}><td>{event.replace(/(\D)(\d+)M/, '$1 $2M')}</td><td>{formatTimeSeconds(rows[0].record_time)}</td>
              <td>{formatTimeSeconds(Math.min(...rows.map(r => Number(r.record_time))))}</td>
              <td>{formatTimeSeconds(rows[rows.length - 1].record_time)}</td></tr>
          })}</tbody>
        </table> : <p>이 학년도에 등록된 개인전 기록이 없습니다.</p>}
        <h2>STEP 과제와 점검일</h2>
        {locked ? <p>기기 일지가 잠겨 있어 과제를 제외했습니다.</p> : steps.length ? steps.map(e => <div key={e.id} className="border-b pb-2 break-inside-avoid">
          <p>{e.date} · {e.values.event} · {e.values.focus} · {e.values.status}</p>
          <p>{e.values.target} {e.values.next && ' / 점검 ' + e.values.next}</p>
        </div>) : <p>저장된 과제가 없습니다.</p>}
        <p>학생 개인용 · 상담, 컨디션, 학습 정보와 지도자 관찰 메모는 제외했습니다.</p>
      </> : <>
        <section>
          <h2>대회와 경기기록</h2>
          <p>대회 일정 {meets.length}개 · 개인전 {records.filter(r => !isRelay(r.event_name)).length}건 · 단체전 {races.filter(r => isRelay(r.record.event_name)).length}경기</p>
          <p>등록된 결승 입상 · 금 {stats.places[0]} · 은 {stats.places[1]} · 동 {stats.places[2]}</p>
          <p className="text-xs text-slate-600">결승 1~3위만 세며 단체전은 팀당 한 번 계산합니다. 일부 선수의 기록만 등록된 대회가 있습니다.</p>
          {meets.length > 0 && <table className="mt-3">
            <thead><tr><th>대회</th><th>계획 인원</th><th>출전 인원</th><th>입상 인원</th></tr></thead>
            <tbody>{meets.map(m => {
              const note = activities.find(e => e.kind === 'meet' && e.schedule === m.id)?.values
              const published = findResult(m)
              return <tr key={m.id}>
                <td>{m.date.slice(5)} · {m.title}</td>
                <td>{note?.planned || m.description?.match(/인원 선수 (\d+)명/)?.[1] || published?.planned || '-'}</td>
                <td>{note?.actual || published?.actual || '-'}</td>
                <td>{note?.winners || published?.prizeWinners || '-'}</td>
              </tr>
            })}</tbody>
          </table>}
          <p className="text-xs text-slate-600">{!locked && '최근 대회 일지, '}참가계획 및 활동 기록 기준입니다. ‘-’는 미확인 값입니다.</p>
        </section>
        <section>
          <h2>학교 수상과 주요 성과</h2>
          {year === 2026 ? <>
            <Counts2026 />
            <p className="mt-2">참가계획 6건 · 예정 연인원 {planned2026}명 · 도대표 10명 선발</p>
            <p>회장배 여자초등부 종합 3위 · 계영 400m 04:18.37 대회 신기록</p>
            <p className="mt-2">11월에는 국가대표 선배와 기본기와 훈련 습관을 돌아봤습니다.</p>
            <p className="text-xs text-slate-600 mt-2">활동 기록 6~8·12쪽. {season.filter(s => s.pending).map(s => s.name).join(' 및 ')} 성과도 지도사례 보고서에 포함됩니다.</p>
          </> : school.total ? <p>수상 통합표 {school.meets}개 대회 · 개인전 {school.individual}건 · 단체전 {school.team}건 · 특별상 {school.counts[3]}건</p>
            : <p>수상 통합표에 이 연도 자료가 없습니다.</p>}
        </section>
        <section>
          <h2>지도·훈련 및 학교생활</h2>
          {locked ? <p className="text-amber-800">기기 일지가 잠겨 있어 일지 집계를 제외했습니다. 보관함을 열면 반영됩니다.</p> : <>
          <table><tbody>
            <tr><th>STEP 지도</th><td>일지 {logs.step}건 · 달성 표시 {logs.achieved}건</td></tr>
            <tr><th>훈련 실시</th><td>{logs.practice}회 · {logs.minutes}분 · {logs.distance.toLocaleString('ko-KR')}m</td></tr>
            <tr><th>훈련 참여</th><td>출결 {logs.marked}건 중 참여 {logs.present}건 (지각·조퇴 포함)</td></tr>
            <tr><th>학습 지원</th><td>{logs.study}건 중 이수 및 교사 확인 {logs.confirmed}건<br />결손 {logs.missed}시수 · 이수 활동 {logs.studied}시수</td></tr>
            <tr><th>안전·진로</th><td>교육·점검 실시 {logs.safety}건 · 진로 활동 완료 {logs.career}건</td></tr>
            <tr><th>입부 관리</th><td>신청 {logs.applicants}건 · 입부 {logs.joined}건</td></tr>
          </tbody></table>
          <p className="mt-2 text-xs text-slate-600">현재 열려 있는 일지의 입력값만 집계합니다. 미입력 항목은 합계에 더하지 않습니다.</p>
          {safety.length > 0 && <>
            <h2 className="mt-4">안전교육 및 점검 실시 내역</h2>
            <table>
              <thead><tr><th>주제</th><th>실시일</th><th>참여 인원</th><th>이수 표시</th></tr></thead>
              <tbody>{safety.map(e => {
                const marks = Object.values(e.marks)
                const count = marks.filter(m => ['참석', '이수'].includes(m.status)).length
                return <tr key={e.id}><td>{e.values.topic}</td><td>{e.date.slice(5)}</td>
                  <td>{e.values.count || count || '-'}</td><td>{marks.filter(m => m.status === '이수').length}</td></tr>
              })}</tbody>
            </table>
          </>}
          </>}
        </section>
      </>}
    </article>
  </div>
}

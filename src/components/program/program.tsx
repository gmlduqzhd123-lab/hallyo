'use client'

import { useRef, useState, type ComponentType } from 'react'
import Link from 'next/link'
import { Activity, BookOpen, CalendarDays, ClipboardCheck, FileChartColumn, GraduationCap, LockKeyhole, Plus, ShieldCheck, UserPlus } from 'lucide-react'
import { fields, sections, tabs, type Kind, type Tab } from '@/lib/program/fields'
import { blankEntry, journalTitle, type Entry, type Reference } from '@/lib/program/journal'
import { todayKorea } from '@/lib/program/season'
import { EntryEditor, playerName } from './entry-editor'
import { mentoring, RecruitGuide } from './history'
import { AnnualReport } from './report'
import { useJournal } from './use-journal'

const icons: Record<Tab, ComponentType<{ size: number }>> = {
  step: Activity, training: CalendarDays, meet: ClipboardCheck, study: BookOpen, safety: ShieldCheck,
  career: GraduationCap, recruit: UserPlus, report: FileChartColumn,
}
const guide = {
  step: '같은 경기 구분의 기록을 비교하고, 이번 훈련에서 바꿀 동작 하나와 다음 점검일을 정하세요.',
  training: '달력의 일정을 선택하면 훈련 내용을 불러옵니다. 실시 후 출결과 선수 컨디션을 기록하세요.',
  meet: '참가계획과 결승 기록을 대조하고 대회 전 준비부터 사후 평가까지 한 일지에 이어 쓰세요.',
  study: '대회로 빠진 수업과 보충학습을 연결하고 이수 여부와 교사 확인을 구분해 기록하세요.',
  safety: '교육과 점검을 실시한 날짜, 참여 선수, 후속 조치를 기록하세요.',
  career: '선배와의 만남, 상급학교 연계와 학생별 진로 목표를 관리하세요.',
  recruit: '신청부터 테스트와 반 편성까지 관리하세요. 입부 후 등록한 선수를 연결할 수 있습니다.',
}
type Props = { data: Reference; entries: Entry[] | null; userId: string; initialTab: Tab; athlete: string; schedule: string; installSql: string }

function InstallGuide({ sql }: { sql: string }) {
  const [message, setMessage] = useState('')
  const ref = process.env.NEXT_PUBLIC_SUPABASE_URL?.match(/^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/)?.[1]
  return <details className="text-sm rounded-xl bg-sky-50 text-accent-navy p-4 space-y-3 print:hidden">
    <summary className="cursor-pointer text-primary">지도진 공유 일지 설치 안내</summary>
    <p>Supabase 프로젝트 관리자가 한 번 설치하면 지도진이 여러 기기에서 일지를 함께 사용할 수 있습니다. 기존 기기 일지는 설치 후 직접 가져오세요.</p>
    {sql ? <>
      <p>아래 SQL을 복사해 이 프로젝트의 SQL Editor에 붙여 넣고 내용을 확인한 뒤 Run을 누르세요. 기존 대회·선수 자료는 변경하지 않습니다.</p>
      <textarea aria-label="공유 일지 설치 SQL" readOnly rows={5} value={sql} onFocus={e => e.target.select()} />
      <div className="flex flex-wrap gap-2">
        <button className="utility text-primary" type="button" onClick={async () => {
          try { await navigator.clipboard.writeText(sql); setMessage('설치 SQL을 복사했습니다.') }
          catch { setMessage('위의 SQL을 선택해 복사하세요.') }
        }}>설치 SQL 복사</button>
        {ref && <a className="utility text-primary" href={'https://supabase.com/dashboard/project/' + ref + '/sql/new'} target="_blank" rel="noreferrer">SQL Editor 열기</a>}
        <button type="button" className="utility" onClick={() => window.location.reload()}>설치 후 새로고침</button>
      </div>
      {message && <p role="status">{message}</p>}
    </> : <p>설치 파일은 저장소의 supabase/manual/2026-12-27_swim_program.sql입니다. 앱 관리자 또는 개발자에게 설치를 요청하세요.</p>}
  </details>
}

export function Program({ data, entries, userId, initialTab, athlete, schedule, installSql }: Props) {
  const [tab, setTab] = useState(initialTab)
  const [person, setPerson] = useState(athlete)
  const [session, setSession] = useState(schedule)
  const [editing, setEditing] = useState<Entry | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const formRef = useRef<HTMLDivElement>(null)
  const store = useJournal(userId, entries, data)
  const locked = store.local && !store.opened
  const kind: Kind = tab === 'report' ? 'step' : tab
  const sessions = data.schedules.filter(s => s.type === (kind === 'training' ? 'training' : 'competition'))
  const scheduleFilter = ['step', 'meet', 'training', 'safety', 'study'].includes(kind)
  const sessionFor = (id: string) => data.schedules.find(s => s.id === id)
  const studentFor = (id: string) => data.athletes.find(p => p.id === id)?.name
  const rows = store.rows.filter(e => e.kind === tab && (!person || e.athlete === person || !!e.marks[person]) &&
    (!session || e.schedule === session) && (!filter || e.values.status === filter) &&
    [e.date, journalTitle(e), studentFor(e.athlete), sessionFor(e.schedule)?.title].join(' ').includes(query.trim()))
    .sort((a, b) => b.date.localeCompare(a.date))
  function start(item: Entry | null) {
    setEditing(item)
    if (item) store.setNotice('')
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ block: 'start' }))
  }
  function switchTo(next: Tab, from?: Entry) {
    if (store.busy || (editing && !confirm('저장하지 않은 입력을 닫을까요?'))) return
    setTab(next)
    const target = (next === 'step' || next === 'training') && from?.athlete ? from.athlete : ''
    const related = from?.kind === 'meet' && next !== 'training' ? from.schedule : ''
    setQuery('')
    setFilter('')
    setPerson(target)
    setSession(related)
    store.setNotice('')
    setEditing(null)
    const nextUrl = new URL(window.location.href)
    nextUrl.search = new URLSearchParams({ tab: next, ...(target && { athlete: target }), ...(related && { schedule: related }) }).toString()
    window.history.replaceState(null, '', nextUrl)
    if (from && next !== 'report') {
      const draft = blankEntry(next, todayKorea(), target, sessionFor(related), data)
      if (next === 'step' && from.kind === 'meet') draft.values.exercise = from.values.review || ''
      if (next === 'training' && from.kind === 'step') {
        draft.values.technique = from.values.target
        draft.marks[from.athlete] = { status: '', note: 'STEP · ' + from.values.event + ' · ' + from.values.focus }
      }
      start(draft)
    }
  }
  function newEntry() {
    const s = sessionFor(session)
    const linked = ['meet', 'safety'].includes(kind) ? '' : person
    start(blankEntry(kind, s && (kind === 'meet' || kind === 'training') ? s.date : todayKorea(), linked, s, data))
  }
  async function save(item: Entry) {
    const error = await store.persist(item)
    if (error) return error
    setSession(item.schedule)
    setPerson(item.athlete)
    setQuery('')
    setFilter('')
    start(null)
  }
  const mode = store.local ? locked ? '기기 일지 잠김' : '현재 기기 일지' : '지도진 공유 일지'
  return <div className="program mx-auto max-w-5xl space-y-5">
    <div className="flex flex-wrap justify-between gap-3 items-center print:hidden">
      <h1 className="text-2xl font-bold text-accent-navy">수영부 운영</h1>
      <span className="text-sm text-teal-800 rounded-xl bg-teal-50 py-2 px-3 inline-flex gap-2 items-center">
        <LockKeyhole size={16} />{mode}
      </span>
    </div>
    <nav aria-label="수영부 운영 메뉴" className="panel grid grid-cols-2 sm:grid-cols-4 gap-1 p-2 print:hidden">
      {Object.entries(tabs).map(([key, title]) => {
        const Icon = icons[key as Tab]
        return <button key={key} type="button" disabled={store.busy} aria-pressed={tab === key}
          onClick={() => switchTo(key as Tab)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl p-3 text-sm text-slate-600 hover:bg-sky-50 aria-pressed:text-white aria-pressed:bg-primary">
          <Icon size={17} />{title}
        </button>
      })}
    </nav>

    {locked && <InstallGuide sql={installSql} />}
    {store.local && !locked ? <div className="text-sm bg-amber-50 rounded-xl p-4 flex items-center gap-3 justify-between flex-wrap print:hidden">
      <p>이 브라우저에만 암호화해 저장합니다. 기기 변경·사이트 데이터 삭제 전에 백업하세요.</p>
      <button type="button" className="utility" onClick={store.backup}>암호화 백업</button>
      <button type="button" className="utility" onClick={() => window.location.reload()}>잠그기</button>
    </div> : <details open={locked} className="panel p-4 text-sm space-y-3 print:hidden">
      <summary className="cursor-pointer text-primary">{locked ? '기기 보관함 열기' : '기기 보관함에서 공유 일지로 가져오기'}</summary>
      <p>{locked
        ? '공유 일지 테이블 설치 전입니다. 이 브라우저에서만 쓸 보관 암호를 정하거나 기존 암호를 입력하세요. 로그인 비밀번호와 다르게 정하세요. 분실한 암호는 복구할 수 없습니다.'
        : '이 기기의 일지 또는 암호화 백업 파일을 열어 공유합니다. 기존 공유 일지는 덮어쓰지 않습니다.'}</p>
      <form className="grid sm:grid-cols-2 gap-3 items-end" onSubmit={e => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        const file = form.get('file')
        const password = form.get('password')
        e.currentTarget.reset()
        void store.open(String(password), file instanceof File && file.size ? file : undefined)
      }}>
        <label className="min-w-0">보관 암호 (10자 이상)
          <input type="password" name="password" required minLength={10} autoComplete="off" />
        </label>
        <label className="min-w-0">백업 파일 (선택)
          <input type="file" name="file" accept=".hallyo" />
        </label>
        <button disabled={store.busy} className="utility text-primary">{locked ? '보관함 열기' : '가져오기'}</button>
      </form>
    </details>}
    <div className="scroll-mt-24 print:hidden" ref={formRef}>
      {store.notice && <p role="status" className="rounded-xl p-3 bg-sky-50 text-primary">{store.notice}</p>}
    </div>
    {tab === 'report' ? <>
      <AnnualReport data={data} entries={store.rows} mode={mode} locked={locked} />
    </> : editing ? <EntryEditor initial={editing} key={editing.id} data={data} onSave={save}
      cancel={() => { if (confirm('저장하지 않은 입력을 닫을까요?')) start(null) }} busy={store.busy} /> : <>
      <section className="panel p-4 sm:p-5 space-y-4 text-sm">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="text-xl text-accent-navy">{sections[kind]}</h2>
          <button type="button" disabled={locked || store.busy} onClick={newEntry} className="utility bg-primary hover:bg-blue-800 text-white disabled:opacity-50">
            <Plus size={17} />{kind === 'recruit' ? '신청 등록' : '새 일지 작성'}
          </button>
        </div>
        <p className="text-slate-600 leading-relaxed">{guide[kind]}</p>
        {kind === 'recruit' && <><RecruitGuide /><Link className="utility text-primary" href="/dashboard/athletes">선수 명단 관리</Link></>}
        {kind === 'training' && <div className="space-y-2">
          <Link className="utility text-primary" href="/dashboard/training">훈련 달력·주간 반복 등록</Link>
          <details className="rounded-xl bg-sky-50 p-3 space-y-2">
            <summary className="text-primary cursor-pointer">2026년 시기별 훈련과 공간 운영</summary>
            <p>1~2월 · 지난 학년도 방학 중 영암과 광주에서 두 차례 전지훈련을 했습니다.</p>
            <p>3~6월 · 어깨 유연성, 지구력, 순발력, 영법과 출발을 중심으로 선발전과 전국대회를 준비했습니다.</p>
            <p>7~8월 · 교육감기 특별훈련과 진남수영장 여름방학 훈련을 계획했습니다.</p>
            <p>9~10월 · 회장배 이후 육상 체력 훈련과 학생종합체육대회 대비 훈련을 계획했습니다.</p>
            <p>11~12월 · 선배와 기본기를 살피고 동계훈련 및 학습 지원 방안을 논의했습니다.</p>
            <p className="text-slate-600">진남수영장 5개 레인을 최대 7개로 늘리는 방안과 교내 체력단련실은 협의 단계였습니다. 일지에는 실제 사용한 공간만 적으세요. · 활동 기록 10·14쪽</p>
          </details>
          <details className="rounded-xl bg-sky-50 p-3">
            <summary className="text-primary cursor-pointer">2027년 동계훈련안 · 미확정</summary>
            <p className="mt-2">1월에는 기초체력·영법을 확인하고 2월에는 스타트·턴과 기록을 점검하는 안입니다. 미참가 학생의 지역 훈련도 포함하며 날짜와 장소는 미정입니다.</p>
          </details>
        </div>}
        {kind === 'career' && <div className="space-y-2">
          <Link className="text-primary underline" href="/dashboard/news-articles/stories#mentoring">동문과 진학 안내</Link>
          <p>선배와의 만남 양식 · 활동 기록 12쪽</p>
          {mentoring.map((name, i) => <button key={i} type="button" disabled={locked || store.busy} className="block text-left bg-sky-50 rounded-xl p-3 w-full text-primary" onClick={() => {
            const row = blankEntry('career', todayKorea(), person)
            Object.assign(row.values, { topic: '선배와의 만남', target: name, hours: '5' })
            start(row)
          }}>{i + 1}일차 · {name}</button>)}
        </div>}
        {kind === 'safety' && <Link className="utility text-primary" href="/dashboard/counseling">개별 상담 일지</Link>}
        <div className="grid gap-3 sm:grid-cols-2 items-end">
          <label className="min-w-0">선수별 조회<select value={person} onChange={e => setPerson(e.target.value)}>
            <option value="">모든 선수</option>
            {data.athletes.map(p => <option key={p.id} value={p.id}>{playerName(p)}</option>)}
          </select></label>
          {scheduleFilter && <label className="min-w-0">{kind === 'training' ? '훈련 일정' : '대회 일정'}<select aria-label="일정별 조회" value={session} onChange={e => setSession(e.target.value)}>
            <option value="">모든 일정</option>
            {sessions.map(s => <option key={s.id} value={s.id}>{s.date} · {s.title}</option>)}
          </select></label>}
          <label>진행 상태<select aria-label="진행 상태 필터" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">전체 상태</option>
            {fields[kind].find(f => f.id === 'status')?.choices?.map(c => <option key={c}>{c}</option>)}
          </select></label>
          <label>일지 검색<input type="search" value={query} placeholder="날짜, 활동명, 선수 이름" onChange={e => setQuery(e.target.value)} /></label>
        </div>
      </section>
      {!locked && <section className="space-y-3">
        <h2 className="text-lg text-accent-navy">작성한 일지 {rows.length}건</h2>
        {!rows.length && <p className="panel text-center p-6 text-slate-500 text-sm">조건에 맞는 일지가 없습니다. 위에서 새 일지를 작성하세요.</p>}
        {rows.map(e => <article key={e.id} className="panel p-4 sm:p-5 space-y-3">
          <div className="flex gap-2 text-sm items-center flex-wrap text-slate-600">
            <span className="rounded-lg px-2 py-1 bg-sky-50 text-primary">{e.values.status}</span>{e.date}
            <strong>{studentFor(e.athlete)}</strong>
            {e.values.next && <span>다음 점검 {e.values.next}</span>}
          </div>
          <h3 className="text-accent-navy">{journalTitle(e)}</h3>
          {e.schedule && <p className="text-sm text-slate-600">{sessionFor(e.schedule)?.title}</p>}
          <details className="text-sm">
            <summary className="text-primary cursor-pointer">기록 상세 보기</summary>
            <dl className="mt-3 space-y-2">
              {fields[e.kind].filter(f => e.values[f.id]).map(f => <div className="grid sm:grid-cols-[11rem_1fr] gap-1" key={f.id}>
                <dt className="text-slate-500">{f.label}</dt><dd className="whitespace-pre-line">{f.type === 'check' ? '확인' : e.values[f.id]}</dd>
              </div>)}
              {Object.entries(e.marks).map(([id, mark]) => <div key={id} className="flex gap-3">
                <dt>{studentFor(id) || '이전 선수'}</dt><dd>{mark.status} {mark.note}</dd>
              </div>)}
            </dl>
          </details>
          <div className="flex gap-2 flex-wrap">
            <button className="utility" disabled={store.busy} onClick={() => start(e)}>수정</button>
            {kind === 'step' && <button className="utility text-primary" onClick={() => {
              const follow = blankEntry('step', todayKorea(), e.athlete, sessionFor(e.schedule))
              for (const f of ['event', 'round', 'focus', 'target', 'goal']) follow.values[f] = e.values[f] || ''
              follow.values.status = '재점검'
              start(follow)
            }}>다음 점검 작성</button>}
            {kind === 'step' && <button className="utility text-primary" onClick={() => switchTo('training', e)}>훈련으로 연결</button>}
            {kind === 'meet' && <button className="utility text-primary" onClick={() => switchTo('study', e)}>보충학습</button>}
            {['meet', 'training', 'recruit'].includes(kind) && <button className="utility text-primary" onClick={() => switchTo('step', e)}>STEP 과제 작성</button>}
            <button className="utility text-rose-700 ml-auto" disabled={store.busy} onClick={async () => {
              if (!confirm('선택한 일지 한 건을 삭제할까요?')) return
              const error = await store.persist(e, true)
              if (error) store.setNotice(error)
            }}>삭제</button>
          </div>
        </article>)}
      </section>}
    </>}
  </div>
}

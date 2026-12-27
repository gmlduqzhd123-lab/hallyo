import { redirect } from 'next/navigation'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Program } from '@/components/program/program'
import { isTab } from '@/lib/program/fields'
import { staffSession, readProgram } from '@/lib/program/server'
import './program.css'

export default async function ProgramPage({ searchParams }: {
  searchParams: Promise<{ tab?: string; athlete?: string; schedule?: string }>
}) {
  const auth = await staffSession()
  if (!auth) redirect('/dashboard')
  const query = await searchParams
  const tab = query.tab && isTab(query.tab) ? query.tab : 'step'
  const result = await readProgram(auth.db).catch(() => null)
  if (!result) return <section className="panel p-6 space-y-4">
    <h1 className="text-xl text-accent-navy">수영부 운영</h1>
    <p role="alert">일지나 선수 자료를 불러오지 못했습니다. 연결 상태와 조회 권한을 확인하세요.</p>
    <a className="utility text-primary" href="/dashboard/program">다시 불러오기</a>
  </section>
  const { entries, ...data } = result
  // DB 설치 전 관리자·개발자에게만 저장소의 설치 파일을 그대로 전달한다.
  const installSql = !entries && ['admin', 'developer'].includes(auth.role)
    ? await readFile(join(process.cwd(), 'supabase/manual/2026-12-27_swim_program.sql'), 'utf8').catch(() => '')
    : ''
  const athlete = tab !== 'report' && data.athletes.some(p => p.id === query.athlete) ? query.athlete! : ''
  const schedule = !['recruit', 'career', 'report'].includes(tab) &&
    data.schedules.some(s => s.id === query.schedule && s.type === (tab === 'training' ? 'training' : 'competition')) ? query.schedule! : ''
  return <Program key={auth.userId + (entries ? '/team' : '/device')} data={data} entries={entries} userId={auth.userId}
    initialTab={tab} athlete={athlete} schedule={schedule} installSql={installSql} />
}

'use client'

import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Upload } from 'lucide-react'
import { importResults } from '@/app/actions/competition-results'
import { Modal } from '@/components/ui/modal'

type Preview = Extract<Awaited<ReturnType<typeof importResults>>, { preview: unknown }>['preview']
const fields = ['대회명', '기록일', '이름', '성별', '학년', '종목', '경기구분', '기록', '순위']

export function ResultUpload() {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<{ rows: unknown[]; preview: Preview }>()
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(0)
  const cache = useQueryClient()
  function close() {
    if (busy) return
    setOpen(false)
    setPending(undefined)
    setError('')
    setSaved(0)
  }
  async function readFile(file: File) {
    setError('')
    setPending(undefined)
    if (!file.name.toLowerCase().endsWith('.xlsx') || file.size > 2 * 1024 * 1024) {
      setError('2MB 이하의 엑셀(.xlsx) 파일을 선택하세요.')
      return
    }
    setBusy(true)
    try {
      const XLSX = await import('xlsx')
      const book = XLSX.read(await file.arrayBuffer(), { sheets: '경기결과', sheetRows: 502 })
      const sheet = book.Sheets['경기결과']
      if (!sheet) return setError('파일에 ‘경기결과’ 시트가 없습니다.')
      const data = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { raw: false, defval: '', blankrows: true })
      if (!data.length || data.length > 500 || sheet['!fullref']) return setError('한 파일에 1~500행을 넣어 주세요.')
      // 대조 메모나 다른 시트는 서버로 전송하지 않습니다.
      const rows = data.map(r => Object.fromEntries(fields.map(field => [field, r[field]])))
      const result = await importResults(rows)
      if ('error' in result) setError(result.error)
      else if ('preview' in result) setPending({ rows, preview: result.preview })
    } catch {
      setError('파일을 읽거나 대조하지 못했습니다. 파일과 네트워크 연결을 확인하세요.')
    } finally {
      setBusy(false)
    }
  }
  async function save() {
    if (!pending || busy) return
    setBusy(true)
    try {
      const result = await importResults(pending.rows, pending.preview.version)
      if ('error' in result) setError(result.error)
      else if ('saved' in result) setSaved(result.saved)
    } catch {
      setError('저장 여부를 확인할 수 없습니다. 같은 파일로 다시 대조하세요.')
    } finally {
      setPending(undefined)
      setBusy(false)
      for (const key of ['competitions', 'competition', 'schedules', 'schedules-all', 'records', 'home-records', 'local_records_analysis']) {
        cache.invalidateQueries({ queryKey: [key] })
      }
    }
  }
  const preview = pending?.preview
  return <>
    <button type="button" onClick={() => setOpen(true)} className="utility gap-2 text-primary whitespace-nowrap">
      <Upload size={18} aria-hidden />결과 가져오기
    </button>
    <Modal isOpen={open} onClose={close} title="여러 대회 결과 가져오기">
      {saved ? <div className="space-y-4">
        <p role="status">선수별 기록 {saved}건을 등록했습니다.</p>
        <button type="button" className="utility w-full" onClick={close}>완료</button>
      </div> : <div className="space-y-4">
        <p>엑셀의 ‘경기결과’ 시트를 기존 기록과 대조합니다. 같은 기록은 건너뛰고 값이 다르면 저장을 멈춥니다.</p>
        <details className="text-sm text-slate-600">
          <summary className="cursor-pointer text-primary">엑셀 작성 방법</summary>
          <p className="mt-2">{fields.join(' · ')}</p>
          <p className="mt-2">첫 줄에 위 열 이름을 입력하세요. 기록일은 2026-05-24, 성별은 남 또는 여, 경기구분은 예선 또는 결승, 기록은 01:02.34 형식입니다. 한 선수의 한 경기를 한 줄에 작성하세요.</p>
          <p className="mt-2">계영은 ‘여자초등부 계영 400M’, ‘혼성혼계영 200M’처럼 종별을 구분하고, 확인한 선수마다 같은 팀 기록을 적으세요.</p>
        </details>
        <input type="file" aria-label="경기결과 엑셀" accept=".xlsx" disabled={busy}
          className="w-full text-sm file:mr-3 file:rounded-xl file:bg-sky-50 file:px-4 file:py-3 file:text-primary"
          onChange={e => {
            const file = e.currentTarget.files?.[0]
            e.currentTarget.value = ''
            if (file) readFile(file)
          }} />
        {busy && <p role="status">{preview ? '다시 대조하고 저장 중입니다.' : '기존 기록과 대조 중입니다.'}</p>}
        {error && <p role="alert" className="text-rose-700">{error}</p>}
        {preview && <>
          <div className="rounded-2xl bg-sky-50 p-4 space-y-1" role="status">
            <p className="text-lg text-primary">신규 {preview.count}건 · 기존 일치 {preview.skipped}건</p>
            <p>개인전 {preview.individuals}건 · 단체전 {preview.relays}경기 ({preview.count - preview.individuals}명분)</p>
          </div>
          <ul className="space-y-2 text-sm">
            {preview.meets.map((m, i) => <li key={i} className="flex gap-3 justify-between">
              <span>{m.isNew && <strong className="text-primary">새 대회 </strong>}{m.title}</span>
              <span className="shrink-0">{m.count}건 추가</span>
            </li>)}
          </ul>
          {preview.meets.some(m => m.isNew) && <p className="text-sm text-slate-600">새 대회는 자료의 첫 경기일부터 마지막 경기일까지를 일정으로 등록합니다.</p>}
          {preview.count > 0 ? <>
            <p className="text-sm text-slate-600">저장한 결과는 비회원도 선수 기록에서 볼 수 있습니다.</p>
            <button type="button" onClick={save} disabled={busy}
              className="bg-primary text-white py-3 rounded-xl w-full disabled:opacity-50">신규 {preview.count}건 저장</button>
          </> : <p>이미 모두 등록된 기록입니다.</p>}
        </>}
      </div>}
    </Modal>
  </>
}

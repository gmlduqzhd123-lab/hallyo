'use client'

import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { FileSpreadsheet } from 'lucide-react'
import { importPlans } from '@/app/actions/competition-plans'
import { planColumns } from '@/lib/plan-format'
import { Modal } from '@/components/ui/modal'

type Preview = Extract<Awaited<ReturnType<typeof importPlans>>, { preview: unknown }>['preview']

async function readPlans(file: File) {
  const XLSX = await import('xlsx')
  const book = XLSX.read(await file.arrayBuffer(), { sheets: Object.keys(planColumns), sheetRows: 502 })
  const input: Record<string, unknown[]> = {}
  for (const [name, fields] of Object.entries(planColumns)) {
    const sheet = book.Sheets[name]
    if (!sheet) return { error: '파일에 ‘' + name + '’ 시트가 없습니다.' }
    if (sheet['!fullref']) return { error: name + ' 시트에 행이 너무 많습니다. 파일을 나눠 주세요.' }
    const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { raw: false, defval: '', blankrows: true })
    input[name] = rows.map(row => Object.fromEntries(fields.map(f => [f, row[f]])))
  }
  return { input }
}

export function PlanUpload() {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState<{ input: unknown; name: string; preview: Preview }>()
  const [busy, setBusy] = useState(false)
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

  async function previewFile(file: File) {
    setError('')
    setPending(undefined)
    if (!file.name.toLowerCase().endsWith('.xlsx') || file.size > 2 * 1024 * 1024) {
      return setError('2MB 이하의 엑셀(.xlsx) 파일을 선택하세요.')
    }
    setBusy(true)
    try {
      const book = await readPlans(file)
      if (book.error) return setError(book.error)
      const result = await importPlans(book.input)
      if ('error' in result) setError(result.error)
      else if ('preview' in result) setPending({ input: book.input, name: file.name, preview: result.preview })
    } catch {
      setError('엑셀을 읽거나 대조하지 못했습니다. 파일과 네트워크 연결을 확인하세요.')
    } finally {
      setBusy(false)
    }
  }

  async function save() {
    if (!pending || busy) return
    setBusy(true)
    try {
      const result = await importPlans(pending.input, pending.preview.version)
      if ('error' in result) setError(result.error)
      else if ('saved' in result) setSaved(result.saved)
    } catch {
      setError('저장 여부를 확인할 수 없습니다. 같은 파일로 다시 대조하세요.')
    } finally {
      setPending(undefined)
      setBusy(false)
      for (const key of ['competitions', 'competition', 'schedules', 'schedules-all']) {
        cache.invalidateQueries({ queryKey: [key] })
      }
    }
  }

  const preview = pending?.preview
  return <>
    <button type="button" className="utility gap-2 text-primary whitespace-nowrap" onClick={() => setOpen(true)}>
      <FileSpreadsheet size={18} aria-hidden />참가계획 가져오기
    </button>
    <Modal isOpen={open} onClose={close} title="참가계획 가져오기">
      {saved ? <div className="space-y-4">
        <p role="status">{saved}개 대회에 반영했습니다. 대회 이름을 눌러 참가계획과 시설 정보를 확인하세요.</p>
        <button type="button" className="utility w-full" onClick={close}>완료</button>
      </div> : <div className="space-y-4 break-keep [overflow-wrap:anywhere]">
        <p>엑셀의 참가계획, 참가선수, 시설 시트를 기존 일정과 대조합니다. 기존 명단과 경기기록은 유지합니다.</p>
        <details className="text-sm text-slate-600 space-y-2">
          <summary className="cursor-pointer text-primary">엑셀 작성 방법</summary>
          <p>한 대회에는 같은 계획번호를 사용하세요. 날짜는 YYYY-MM-DD, 학년은 숫자, 성별은 남 또는 여로 입력하세요.</p>
          {Object.entries(planColumns).map(([name, fields]) =>
            <p key={name}><strong>{name}</strong><br />{fields.join(' · ')}</p>)}
        </details>
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="file" aria-label="참가계획 엑셀" accept=".xlsx" disabled={busy}
            className="peer sr-only"
            onChange={e => {
              const file = e.currentTarget.files?.[0]
              e.currentTarget.value = ''
              if (file) previewFile(file)
            }} />
          <span className="utility shrink-0 text-primary peer-focus-visible:ring-2 peer-disabled:opacity-60">{pending ? '다시 선택' : '엑셀 선택'}</span>
          <span className="text-sm text-slate-600">{pending?.name ?? '2MB 이하의 .xlsx 파일'}</span>
        </label>
        {busy && <p role="status">{preview ? '다시 대조하고 저장 중입니다.' : '일정과 명단을 대조 중입니다.'}</p>}
        {error && <p role="alert" className="text-rose-700">{error}</p>}
        {preview && <>
          <p role="status" className="rounded-xl bg-sky-50 px-4 py-3 text-primary">
            {['신규', '보완', '유지'].map(k => k + ' ' + preview.meetings.filter(m => m.status === k).length + '개').join(' · ')}
          </p>
          <ul className="divide-y divide-slate-100 text-sm">
            {preview.meetings.map((m, i) => <li key={i} className="space-y-1 py-3">
              <p><strong className="mr-2 text-primary">{m.status}</strong>{m.title}</p>
              <p className="text-slate-600">선수 {m.athletes}명 · 인솔 {m.staff}명 · 숙소 {m.hotels}곳 · 식당 {m.restaurants}곳</p>
              {m.missing.length > 0 && <p className="text-amber-800">재학생 명단에 없는 {m.missing.length}명은 계획 인원에만 포함합니다. 참가선수 시트 {m.missing.join(', ')}행을 확인하세요.</p>}
              {m.warnings.map(w => <p className="text-amber-800" key={w}>{w}</p>)}
            </li>)}
          </ul>
          {preview.count ? <>
            <p className="text-sm text-slate-600">대회명·날짜·경기장은 공개됩니다. 참가계획과 명단, 숙소·식당은 승인된 회원이 볼 수 있습니다.</p>
            <button type="button" disabled={busy} onClick={save}
              className="bg-primary text-white py-3 rounded-xl w-full disabled:opacity-50">{preview.count}개 대회 반영</button>
          </> : <p>추가로 반영할 내용이 없습니다.</p>}
        </>}
      </div>}
    </Modal>
  </>
}

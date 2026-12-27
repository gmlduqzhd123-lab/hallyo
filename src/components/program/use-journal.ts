'use client'

import { useRef, useState } from 'react'
import { confirmStaff, saveJournal, transferJournal } from '@/app/actions/program'
import { type Entry, type Reference, validReferences } from '@/lib/program/journal'
import { lockEntries, unlockEntries } from '@/lib/program/vault'
import { todayKorea } from '@/lib/program/season'

export function useJournal(userId: string, initial: Entry[] | null, data: Reference) {
  const [rows, setRows] = useState(initial ?? [])
  const [busy, setBusy] = useState(false)
  const [opened, setOpened] = useState(false)
  const [notice, setNotice] = useState('')
  const vault = useRef({ password: '', raw: null as string | null })
  const key = 'hallyo.private.program.' + userId
  const local = initial === null

  async function open(password: string, file?: File) {
    setNotice('')
    setBusy(true)
    try {
      if (!await confirmStaff(userId)) return setNotice('지도진 권한을 다시 확인하세요.')
      if (file && file.size > 8000000) return setNotice('8MB 이하의 보관 파일을 선택하세요.')
      const stored = localStorage.getItem(key)
      const raw = file ? await file.text() : stored
      if (!local && !raw) return setNotice('이 기기에 이관할 일지가 없습니다.')
      if (password.length < 10) return setNotice('10자 이상의 전용 보관 암호를 입력하세요.')
      const entries = raw ? await unlockEntries(raw, password) : []
      if (local) {
        if (file && stored && stored !== raw) return setNotice('다른 일지가 있는 기기에는 덮어쓸 수 없습니다.')
        const sealed = raw ?? await lockEntries([], password)
        if (!raw && !confirm('이 브라우저에서 새 보관함을 만듭니다. 암호는 복구할 수 없습니다. 계속할까요?')) return
        if (localStorage.getItem(key) !== stored) return setNotice('다른 창에서 보관함이 변경되었습니다. 다시 열어 주세요.')
        localStorage.setItem(key, sealed)
        vault.current = { password, raw: sealed }
        setRows(entries)
        setOpened(true)
        setNotice('기기 보관함을 열었습니다. ' + entries.length + '건')
      } else {
        const candidates = entries.filter(e => !rows.some(row => row.id === e.id))
        if (!candidates.length) return setNotice('새로 가져올 일지가 없습니다.')
        if (!candidates.every(e => validReferences(e, data))) return setNotice('선수 명단 또는 연결 일정이 일치하지 않습니다.')
        if (!confirm('기존 공유 일지를 유지하고 새 일지 ' + candidates.length + '건을 지도진과 공유할까요?')) return
        let done = 0
        for (let i = 0; i < candidates.length; i += 10) {
          const part = candidates.slice(i, i + 10)
          const result = await transferJournal(part)
          if ('error' in result) return setNotice(done + '건 이관 완료. ' + result.error)
          done += part.length
          setRows(prev => [...prev, ...part.map(e => ({ ...e, revision: 1 }))])
        }
        setNotice(done + '건을 공유 일지에 등록했습니다. 기기 원본은 유지했습니다.')
      }
    } catch { setNotice('열 수 없습니다. 보관 암호, 파일, 브라우저 저장 권한을 확인하세요.') }
    finally { setBusy(false) }
  }

  function backup() {
    if (!vault.current.raw) return
    const url = URL.createObjectURL(new Blob([vault.current.raw], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'Hallyo-' + todayKorea() + '.hallyo'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }

  async function persist(item: Entry, remove = false) {
    if (busy) return '저장 중입니다.'
    if (!remove && !validReferences(item, data)) return '선수 명단과 연결 일정을 확인하세요.'
    setNotice('')
    setBusy(true)
    try {
      const remaining = rows.filter(e => e.id !== item.id)
      if (local) {
        if (!opened || !await confirmStaff(userId)) return '권한과 기기 보관함을 확인하세요.'
        const next = remove ? remaining : [{ ...item, revision: item.revision + 1 }, ...remaining]
        const raw = await lockEntries(next, vault.current.password)
        if (localStorage.getItem(key) !== vault.current.raw) return '다른 창에서 변경되었습니다. 다시 열어 주세요.'
        localStorage.setItem(key, raw)
        vault.current.raw = raw
        setRows(next)
      } else {
        const result = await saveJournal(item, remove)
        if ('error' in result) return result.error
        setRows(remove ? remaining : [result.saved, ...remaining])
      }
      setNotice((local ? '이 브라우저의 암호화 보관함' : '지도진 공유 일지') + (remove ? '에서 삭제했습니다.' : '에 저장했습니다.'))
    } catch { return '저장하지 못했습니다. 연결과 저장 공간을 확인하세요.' }
    finally { setBusy(false) }
  }
  return { rows, local, busy, opened, notice, setNotice, open, backup, persist }
}

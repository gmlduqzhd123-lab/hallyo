'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { PageHeader } from '@/components/ui/page-header'

import { initial, ListState } from './list-state'

// 선수 이름은 주소나 영구 저장소에 남기지 않고 기록 메뉴 안에서만 유지합니다.
export default function RecordsLayout({ children }: { children: React.ReactNode }) {
  const [filters, update] = useState(initial)
  const path = usePathname()
  const national = path === '/dashboard/records/nationwide'
  return (
    <ListState.Provider value={{ filters, update }}>
      <div className="space-y-5 max-w-6xl mx-auto">
        {(national || path === '/dashboard/records' || path === '/dashboard/records/local') && <>
          <PageHeader title="선수 기록" settingKey="desc_records" defaultDescription="우리 학교 선수별 기록과 전국 대회 순위를 확인하세요." />
          <nav aria-label="기록 종류" className="grid grid-cols-2 rounded-2xl bg-slate-200/70 p-1 gap-1 max-w-lg">
            {[['우리 학교', '/dashboard/records'], ['전국 기록', '/dashboard/records/nationwide']].map(([label, href], i) => (
              <Link key={href} href={href} aria-current={national === Boolean(i) ? 'page' : undefined}
                className="text-center font-bold rounded-xl py-3 text-sm text-slate-600 aria-[current=page]:bg-primary aria-[current=page]:text-white">
                {label}
              </Link>
            ))}
          </nav>
        </>}
        {children}
      </div>
    </ListState.Provider>
  )
}

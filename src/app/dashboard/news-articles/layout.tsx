'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { pressRoot } from '@/lib/press-meets'

const links = [
  ['', '기사 모음'], ['/registered', '등록 기사'], ['/stories', '동문·진학'], ['/report', '보도 통계'],
]

export default function PressLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <nav aria-label="보도 기사 메뉴" className="flex bg-slate-200/70 rounded-xl p-1 gap-1 print:hidden">
        {links.map(([suffix, name]) => (
          <Link key={name} href={pressRoot + suffix}
            aria-current={path === pressRoot + suffix || (!suffix && /\/\d+$/.test(path)) ? 'page' : undefined}
            className="flex flex-1 items-center justify-center text-center text-xs sm:text-sm text-slate-700 font-bold min-h-11 rounded-lg aria-[current=page]:text-primary aria-[current=page]:bg-white aria-[current=page]:shadow-sm hover:bg-white/50">
            {name}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  )
}

import Link from 'next/link'
import { Timer, CalendarDays, Bell, Activity, Calendar } from 'lucide-react'

export function QuickLinks({ guest = false }: { guest?: boolean }) {
  const links = [
    { title: '선수 기록', href: 'records', icon: Timer },
    { title: '대회 일정', href: 'competitions', icon: Calendar },
    guest ? { title: '공지사항', href: 'notices', icon: Bell } : { title: '훈련 일정', href: 'training', icon: CalendarDays },
    { title: '기록 분석', href: 'record-analysis', icon: Activity },
  ]
  return (
    <nav aria-label="바로가기" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {links.map(({title, href, icon: Icon}) => (
        <Link key={href} href={'/dashboard/' + href}
          className="panel group flex gap-3 items-center sm:flex-col sm:items-start lg:flex-row lg:items-center p-3 sm:p-4 font-bold text-sm lg:text-base hover:border-primary/50 transition-colors">
          <span className="rounded-xl bg-sky-50 text-primary p-2 group-hover:bg-primary group-hover:text-white"><Icon size={21} /></span>
          {title}
        </Link>
      ))}
    </nav>
  )
}

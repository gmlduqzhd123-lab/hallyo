'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Bell, CalendarDays, ChevronRight } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

export function HomeUpdates({ guest = false }: { guest?: boolean }) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date())
  const { data, isPending, isError, refetch } = useQuery({
    staleTime: 0,
    queryKey: ['home-updates', guest, today],
    queryFn: async () => {
      const client = createClient()
      let news = client.from('notices').select('title').eq('is_deleted', false)
      if (guest) news = news.eq('is_public', true)
      const [notice, schedule] = await Promise.all([
        news.order('created_at', { ascending: false }).limit(1).maybeSingle(),
        client.from('schedules').select('title,date,end_date').eq('is_deleted', false)
          .eq('type', guest ? 'competition' : 'training')
          .or(`date.gte.${today},end_date.gte.${today}`).order('date').limit(1).maybeSingle(),
      ])
      if (notice.error || schedule.error) throw notice.error || schedule.error
      return { notice: notice.data, schedule: schedule.data }
    },
  })
  if (isPending) return <p className="panel p-4 text-sm" role="status">일정과 공지를 확인하고 있어요.</p>
  if (isError) return <div className="panel p-4 text-sm">일정과 공지를 불러오지 못했습니다. <button className="utility" onClick={() => refetch()}>다시 시도</button></div>
  const { schedule, notice } = data
  const when = schedule && (schedule.date <= today ? '오늘' : schedule.date.slice(5).replace('-', '.'))
  return (
    <section aria-label="새 소식" className="panel divide-y">
      {[
        { icon: CalendarDays, title: guest ? '대회 일정' : '훈련 일정', href: guest ? 'competitions' : 'training', text: schedule ? when + ' · ' + schedule.title : '예정된 일정이 없습니다.' },
        { icon: Bell, title: guest ? '공개 공지' : '최근 공지', href: 'notices', text: notice?.title || '등록된 공지가 없습니다.' },
      ].map(({ icon: Icon, title, text, href }) => (
        <Link key={href} href={'/dashboard/' + href} className="flex items-center gap-3 px-4 py-4 hover:text-primary">
          <span className="flex items-center gap-2 text-sm text-teal-800 font-bold shrink-0"><Icon size={17} />{title}</span>
          <span className="truncate text-sm flex-1">{text}</span><ChevronRight size={16} />
        </Link>
      ))}
    </section>
  )
}

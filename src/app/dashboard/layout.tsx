'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { ClipboardList, Medal, Users, Calendar, CalendarDays, BookOpen, Video, Bell, Settings, Menu, X, LogOut, Home, Image as ImageIcon, Film, History, Trophy, Code2, User, Timer, Newspaper, Activity, Swords, Target, ArrowUp, Download, QrCode, LogIn, Compass } from 'lucide-react'
import { logout } from '../actions/auth'
import { createClient } from '@/utils/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { GlobalSearch } from '@/components/global-search'
import { AppFooter } from '@/components/app-footer'
import { GUEST_HOME, isGuestPath } from '@/lib/guest'
import { DashboardRole } from '@/components/dashboard/role'

type NavItem = { name: string; icon: typeof Home; href: string; restrictedTo?: string[]; hideFromMenu?: boolean }
const sections: { title: string; items: NavItem[] }[] = [
  { title: '기록과 선수', items: [
    { name: '선수 명단', icon: Users, href: '/dashboard/athletes' },
    { name: '선수 기록', icon: Timer, href: '/dashboard/records' },
    { name: '역대 수상 실적', icon: Medal, href: '/dashboard/awards' },
    { name: '기록 분석', icon: Activity, href: '/dashboard/record-analysis' },
    { name: '라이벌 비교', icon: Swords, href: '/dashboard/rival-comparison' },
    { name: '순위 시뮬레이터', icon: Target, href: '/dashboard/rank-simulator' },
  ] },
  { title: '일정과 공지', items: [
    { name: '대회 일정', icon: Calendar, href: '/dashboard/competitions' },
    { name: '훈련 일정', icon: CalendarDays, href: '/dashboard/training' },
    { name: '공지사항', icon: Bell, href: '/dashboard/notices' },
  ] },
  { title: '영상과 소식', items: [
    { name: '수영 관련 영상', icon: Video, href: '/dashboard/videos' },
    { name: '대회 영상', icon: Film, href: '/dashboard/competition-videos' },
    { name: '활동 사진', icon: ImageIcon, href: '/dashboard/photos' },
    { name: '수영부 연혁', icon: History, href: '/dashboard/history' },
    { name: '보도 기사', icon: Newspaper, href: '/dashboard/news-articles' },
    { name: '명예의 전당', icon: Trophy, href: '/dashboard/hall-of-fame' },
  ] },
  { title: '내 활동과 관리', items: [
    { name: '마이 페이지', icon: User, href: '/dashboard/mypage' },
    { name: '수영부 운영', icon: ClipboardList, href: '/dashboard/program', restrictedTo: ['admin', 'developer', 'coach'], hideFromMenu: true },
    { name: '상담 일지', icon: BookOpen, href: '/dashboard/counseling', restrictedTo: ['admin', 'developer', 'coach'] },
    { name: '개발 일지', icon: Code2, href: '/dashboard/developers' },
    { name: '환경 설정', icon: Settings, href: '/dashboard/settings', restrictedTo: ['developer'] },
  ] },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const menu = useRef<HTMLDialogElement>(null)
  const [showScrollTop, setShowScrollTop] = useState(false)
  const pathname = usePathname()
  const supabase = createClient()
  const { data: userRole } = useQuery({
    queryKey: ['user_role'],
    queryFn: async () => {
      const { data: authData } = await supabase.auth.getUser()
      if (!authData.user) return null
      
      const { data, error } = await supabase
        .from('users')
        .select('role')
        .eq('id', authData.user.id)
        .single()
        
      if (error) return null
      return data.role
    }
  })

  const home = userRole ? '/dashboard' : GUEST_HOME
  const isActive = (href: string) => pathname === href || (href !== '/dashboard' && pathname.startsWith(href + '/'))
  const homeItem = { href: home, name: userRole ? '홈' : '둘러보기 홈', icon: userRole ? Home : Compass }
  const allowed = sections.map(section => ({
    ...section,
    items: section.items.filter(item => userRole
      ? !item.restrictedTo || item.restrictedTo.includes(userRole)
      : isGuestPath(item.href)),
  }))
  const visible = allowed.map(section => ({
    ...section,
    items: section.items.filter(item => !item.hideFromMenu),
  }))

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 300)
    const close = () => menu.current?.close()
    const wide = window.matchMedia('(min-width: 768px)')
    wide.addEventListener('change', close)
    window.addEventListener('scroll', onScroll)
    return () => {
      wide.removeEventListener('change', close)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const closeMenu = () => menu.current?.close()
  const link = ({ name, icon: Icon, href }: NavItem) => (
    <Link key={href} href={href} onClick={closeMenu} aria-current={isActive(href) ? 'page' : undefined}
      className="flex gap-3 items-center min-h-11 px-3 py-2 text-sm rounded-xl font-semibold text-slate-600 hover:bg-sky-50 aria-[current=page]:bg-primary aria-[current=page]:text-white">
      <Icon size={18} />{name}
    </Link>
  )
  const navigation = (
    <nav aria-label="전체 메뉴" className="p-4">
      {link(homeItem)}
      {visible.map(({ title, items }) => items.length > 0 && (
        <div key={title} className="mt-4">
          <p className="text-xs text-slate-500 font-bold px-3 mb-1">{title}</p>
          {items.map(link)}
        </div>
      ))}
      <div className="mt-3 pt-3 border-t">
        {userRole ? (
          <button onClick={() => logout()} className="flex gap-3 items-center min-h-11 px-3 text-sm text-rose-700 font-semibold">
            <LogOut size={18} />로그아웃
          </button>
        ) : <>
          {link({ name: '로그인', href: '/login', icon: LogIn })}
          {link({ name: '회원가입', href: '/signup', icon: User })}
        </>}
      </div>
    </nav>
  )
  const utilities = (
    <div className="flex items-center gap-2">
      <button data-ys-install="" onClick={closeMenu} className="utility"><Download size={17} />앱 설치</button>
      <button data-qr="" onClick={closeMenu} className="utility" aria-label="QR 코드로 접속"><QrCode size={17} />QR</button>
    </div>
  )
  const brand = (
    <Link href={home} className="flex items-center gap-2 text-primary font-bold text-sm tracking-wide shrink-0">
      <Image src="/logo.png" width={40} height={40} alt="여수한려초 수영부" />HALLYOSWIM
    </Link>
  )
  return (
    <DashboardRole.Provider value={userRole}>
      <div className="min-h-dvh flex">
        <aside className="hidden md:block w-56 lg:w-60 h-dvh sticky top-0 overflow-y-auto bg-white border-r">
          <div className="px-5 py-3 border-b">{brand}</div>
          {navigation}
        </aside>
        <main className="flex-1 flex flex-col min-w-0 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
          <header className="flex items-center justify-between gap-3 min-h-16 px-4 lg:px-8 bg-white border-b sticky top-0 z-30">
            <div className="md:hidden">{brand}</div>
            <span className="hidden lg:block font-bold text-slate-700">
              {allowed.flatMap(group => group.items).find(item => isActive(item.href))?.name || homeItem.name}
            </span>
            <div className="hidden md:block lg:ml-auto">{utilities}</div>
            {userRole ? <GlobalSearch /> : <Link href="/login" className="utility text-primary"><LogIn size={16} />로그인</Link>}
          </header>
          {!userRole && pathname !== GUEST_HOME && (
            <div className="flex items-center justify-between bg-sky-50 text-primary text-sm px-4 lg:px-8">
              <span className="inline-flex items-center gap-2"><Compass size={16} />비회원 둘러보기</span>
              <Link href="/signup" className="py-3 font-bold">회원가입</Link>
            </div>
          )}
          {userRole && (pathname === '/dashboard/competitions' || pathname === '/dashboard/training') && (
            <nav aria-label="일정 종류" className="flex gap-2 px-4 pt-4 md:hidden">
              {['competitions', 'training'].map(path => (
                <Link key={path} className="utility flex-1 aria-[current=page]:bg-primary aria-[current=page]:text-white"
                  href={'/dashboard/' + path} aria-current={pathname === '/dashboard/' + path ? 'page' : undefined}>
                  {path === 'training' ? '훈련 일정' : '대회 일정'}
                </Link>
              ))}
            </nav>
          )}
          <div className="w-full flex-1 px-4 py-5 lg:p-8 min-w-0">{children}</div>
          <AppFooter className="px-4 pb-8" />
          {showScrollTop && <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 md:bottom-6 bg-primary text-white p-3 rounded-full shadow-lg z-20"
            aria-label="맨 위로 가기"><ArrowUp size={20} /></button>}
        </main>
        <nav aria-label="빠른 이동" className="mobile-nav">
          {[
            { href: home, icon: Home, label: '홈' },
            { href: '/dashboard/records', icon: Timer, label: '기록' },
            { href: '/dashboard/competitions', icon: CalendarDays, label: '일정' },
          ].map(({ href, icon: Icon, label }) => (
            <Link key={href} href={href} aria-current={isActive(href) || (label === '일정' && pathname === '/dashboard/training') ? 'page' : undefined}>
              <Icon size={22} />{label}
            </Link>
          ))}
          <button aria-label="전체 메뉴 열기" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
            <Menu size={22} />전체
          </button>
        </nav>
        <dialog ref={menu} aria-label="전체 메뉴" className="ml-auto h-dvh max-h-dvh w-80 max-w-[95vw] overscroll-contain backdrop:bg-slate-950/40"
          onClick={e => { if (e.target === e.currentTarget && e.clientX < e.currentTarget.getBoundingClientRect().left) closeMenu() }}>
          <div className="flex items-center justify-between p-4 sticky top-0 bg-white border-b">
            {utilities}
            <button className="p-3" onClick={closeMenu} aria-label="전체 메뉴 닫기"><X size={20} /></button>
          </div>
          {navigation}
        </dialog>
      </div>
    </DashboardRole.Provider>
  )
}

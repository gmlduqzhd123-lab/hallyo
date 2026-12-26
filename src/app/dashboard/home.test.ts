import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DashboardRole } from '@/components/dashboard/role'
import type { UserRole } from '@/types/database'
import DashboardPage from './page'
import MyPage from './mypage/page'

vi.mock('@/utils/supabase/client', () => ({ createClient: () => ({}) }))
vi.mock('@/app/actions/auth', () => ({ logout: vi.fn() }))
vi.mock('@/app/actions/settings', () => ({ updateCompetitionChecklist: vi.fn() }))

function renderPage(Page: typeof DashboardPage, role: UserRole) {
  const client = new QueryClient()
  client.setQueryData(['athletes', 'active'], [{ gender: 'M' }, { gender: 'F' }])
  client.setQueryData(['upcoming_competition'], { title: '수영대회', date: '2026-05-02' })
  client.setQueryData(['home-picker'], { athletes: [] })
  return renderToStaticMarkup(createElement(QueryClientProvider, { client },
    createElement(DashboardRole.Provider, { value: role }, createElement(Page))))
}

describe('회원 홈과 마이 페이지', () => {
  afterEach(() => { vi.useRealTimers() })

  it('회원 홈에서 대회, 선수 현황, 네 가지 메뉴와 읽을거리를 순서대로 표시한다', () => {
    // 한국에서는 이미 대회 당일인 오전 0시 5분입니다.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-05-01T15:05:00Z'))
    const home = renderPage(DashboardPage, 'parents')
    const items = ['홈 ✨', 'D-Day', '필수 준비물 체크', '총 2명',
      ...['competitions', 'training', 'records', 'record-analysis'].map(path => `href="/dashboard/${path}"`),
      '수영부 에세이', '마음의 목소리', '사랑의 편지', '수영 상식 퀴즈', '앱 설치하고']
    let cursor = -1
    for (const item of items) {
      const index = home.indexOf(item)
      expect(index, item).toBeGreaterThan(cursor)
      cursor = index
    }
    expect(home).not.toContain('자녀 기록')
    expect(home).not.toContain('/dashboard/awards')
  })

  it('개인 기록과 운영 도구를 마이 페이지에서 역할에 맞게 표시한다', () => {
    expect(renderPage(MyPage, 'parents')).toContain('자녀 기록')
    expect(renderPage(MyPage, 'athlete')).toContain('내 기록')
    const coach = renderPage(MyPage, 'coach')
    expect(coach).toContain('대회 기록 입력')
    expect(coach).not.toContain('승인 대기')
    expect(renderPage(MyPage, 'admin')).toContain('승인 대기')
    expect(renderPage(DashboardPage, 'admin')).not.toContain('대회 기록 입력')
  })
})

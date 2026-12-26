import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GET } from './route'

const { client } = vi.hoisted(() => ({ client: vi.fn() }))
vi.mock('@/utils/supabase/server', () => ({ createClient: client }))

function setup(role: string | null, status = 'approved') {
  const contains = vi.fn().mockResolvedValue({ data: [{ code: '2012-001' }] })
  const from = vi.fn((table: string) => ({
    select() { return this },
    eq() { return this },
    single: async () => ({ data: table === 'users' ? { role, status } : { name: '가상 선수' } }),
    order: () => ({ contains, data: [] }),
  }))
  client.mockResolvedValue({ auth: { getUser: async () => ({ data: { user: role && { id: 'test' } } }) }, from })
  return { from, contains }
}

describe('GET /api/awards', () => {
  beforeEach(() => vi.clearAllMocks())
  const request = new Request('https://example.invalid/api/awards')
  it.each([[null, 'approved', 401], ['athlete', 'approved', 403], ['coach', 'pending', 403], ['parents', 'approved', 403]] as const)(
    '권한 없는 사용자가 명세를 쿼리할 수 없다 (%s, %s)', async (role, status, code) => {
      const { from } = setup(role, status)
      const res = await GET(request)
      expect(res.status).toBe(code)
      expect(res.headers.get('Cache-Control')).toContain('no-store')
      expect(from).not.toHaveBeenCalledWith('swim_awards')
    })
  it('선수 ID로 확인한 이름에 한정해 후보만 조회한다', async () => {
    const { contains } = setup('coach')
    const res = await GET(new Request(request.url + '?athleteId=test'))
    expect(res.status).toBe(200)
    expect(contains).toHaveBeenCalledWith('members', ['가상 선수'])
    expect(await res.json()).toEqual([{ code: '2012-001' }])
  })
  it('미등록 자료를 전체 수상 0건으로 표시하지 않는다', async () => {
    setup('admin')
    expect((await GET(request)).status).toBe(503)
  })
})

import { describe, expect, it } from 'vitest'
import { type DeveloperData, groupProfiles, isFeatured } from './profiles'

function developer(name: string): DeveloperData {
  return {
    id: name, name, role: null, bio: null, introduction: null, photo_url: null, youtube_url: null,
    blog_url: null, instagram_url: null, github_url: null, email: null, created_at: '',
  }
}

describe('개발자 소개', () => {
  it('등록된 약력이 없어도 각 개발자의 앱 모음을 바로 열 수 있다', () => {
    const { featured, others } = groupProfiles([])
    expect(others).toEqual([])
    expect(featured.map(p => [p.name, p.alias, new URL(p.catalog).searchParams.get('creator')])).toEqual([
      ['엽쌤', '김희엽', '엽쌤스쿨'],
      ['찰떡쌤', '달디단', '찰떡쌤'],
    ])
    expect(featured[0].more).toHaveLength(4)
    for (const app of featured[1].items) expect(app.href).toMatch(/^https:\/\//)
  })

  it('실명, 별칭과 두 이름을 병기한 정보는 같은 카드에서 관리한다', () => {
    const names = ['김희엽', '찰떡쌤', '달디단', '찰떡쌤 (달디단)', '달디단(찰떡쌤)']
    const { featured, others } = groupProfiles(names.map(developer))
    expect(others).toEqual([])
    expect(featured).toHaveLength(2)
    expect(featured[0].records.map(dev => dev.name)).toEqual(['김희엽'])
    expect(featured[1].records.map(dev => dev.name)).toEqual(names.slice(1))
    expect(names.every(isFeatured)).toBe(true)
    expect(groupProfiles([]).featured[1].records).toEqual([])
  })

  it('이름 일부가 겹치는 다른 개발자의 데이터와 표시 순서를 유지한다', () => {
    const extra = ['달디단친구', '다른 선생님'].map(developer)
    expect(groupProfiles([extra[0], developer('엽쌤'), extra[1]]).others).toEqual(extra)
    expect(isFeatured('달디단친구')).toBe(false)
  })
})

export type DeveloperData = {
  id: string
  name: string
  role: string | null
  bio: string | null
  introduction: string | null
  photo_url: string | null
  youtube_url: string | null
  blog_url: string | null
  instagram_url: string | null
  github_url: string | null
  email: string | null
  created_at: string
}

// 프로필 그림, 활동 이력, 앱 수와 주소는 엽떡스쿨 개발자 소개 기준 (2026. 12.)
// https://gmlduqzhd123-lab.github.io/YD_School/
export type ProfileItem = {
  label: string
  description: string
  note?: string
  href?: string
}

export type ProfileLink = { label: string; href: string }

type Profile = {
  name: string
  alias: string
  portrait: string
  tagline: string
  summary: string
  heading: string
  items: ProfileItem[]
  more?: ProfileItem[]
  appCount: number
  catalog: string
  links: ProfileLink[]
}

const catalog = 'https://gmlduqzhd123-lab.github.io/YD_School/?creator='
const tidyTask = 'https://djqanrudgns12.github.io/Tidy-Task-Local/'

const profiles: Profile[] = [
  {
    name: '엽쌤',
    alias: '김희엽',
    portrait: '/developers/yeopssam.webp',
    tagline: '경계를 넘어서는 교육',
    summary: '글쓰기와 아카펠라를 좋아하는 여수한려초 수영부 감독교사입니다. 2016년부터 독서인문교육과 AI·디지털 교육, 발명 수업을 해 왔습니다. 수업에 필요한 앱을 직접 만들어 동료 선생님들과 나눕니다.',
    heading: '걸어온 길',
    items: [
      { label: '수업 연구', description: '2024 수업혁신사례연구대회 전국 2등급(교육부장관표창), 2025 전국대회 컨설턴트' },
      { label: 'AI·디지털', description: '2026 INAI 국제 AI 어워즈 은상, AI 중점학교 운영 담당' },
      { label: '책과 무대', description: '직접 쓰거나 집필을 지도한 책 15권, 강연·공연 139회', note: '2026년 12월 기준' },
    ],
    more: [
      { label: '연수·강의', description: '2025 전남교육연수원 우수강사, 에듀테크 현장지원단' },
      { label: '독서·글쓰기', description: '2022·2023 예스24 어린이 독후감 대회 지도교사상, 독서인문선도교실 선도교사' },
      { label: '발명·통계', description: '2022년부터 발명영재 강사, 2023 전국학생통계활용대회 지도교사상' },
      { label: '아카펠라', description: '2016년부터 교사 아카펠라 팀 ‘아카라카’에서 활동' },
    ],
    appCount: 41,
    catalog: catalog + encodeURIComponent('엽쌤스쿨'),
    links: [
      { label: '홈페이지', href: 'https://ysschool.vercel.app/' },
      { label: '프로필', href: 'https://ysschool.vercel.app/portfolio' },
      { label: '유튜브', href: 'https://www.youtube.com/@yeopssam' },
      { label: '아카라카', href: 'https://www.youtube.com/@acappellaakaraka' },
    ],
  },
  {
    name: '찰떡쌤',
    alias: '달디단',
    portrait: '/developers/chaltteokssam.webp',
    tagline: '초등교사의 우당탕탕 개발일지',
    summary: 'AI를 활용한 수업을 구상하는 초등교사입니다. 선생님들이 교실에서 바로 쓸 수 있는 도구와 사이트를 바이브코딩으로 만들어 나눕니다. 개발 과정과 새로 배운 AI 활용법은 쓰레드와 유튜브에 기록합니다.',
    heading: '대표 앱',
    items: [
      { label: 'Tidy Task', description: '할 일 메모와 D-Day, 교실 도구 13가지를 모은 윈도우 앱', href: tidyTask },
      { label: '슉쇽', description: '단축키로 화면을 캡처하고 확대해 판서하는 도구. 스파크쌤과 함께 만들었습니다.', href: 'https://shookshok.link/' },
      { label: '롤린썬더', description: '레이스와 생존 게임으로 발표자를 뽑는 앱', href: 'https://www.rollinthunder.net/' },
      { label: '쌤유니버스 보카', description: '낱말 문제를 풀며 성문을 지키는 어휘 게임', href: 'https://voca.ssamuniverse.com/' },
    ],
    appCount: 8,
    catalog: catalog + encodeURIComponent('찰떡쌤'),
    links: [
      { label: '쓰레드', href: 'https://www.threads.com/@chaltteokteach' },
      { label: '인스타그램', href: 'https://www.instagram.com/chaltteokteacher/' },
      { label: '유튜브', href: 'https://www.youtube.com/channel/UCjv6N0MMoHqUd_5Ze8AE_9w' },
      { label: 'Tidy Task', href: tidyTask },
    ],
  },
]

function matches(profile: Profile, name: string) {
  const key = name.replace(/\s/g, '')
  return key === profile.name || key === profile.alias ||
    key === `${profile.name}(${profile.alias})` || key === `${profile.alias}(${profile.name})`
}

export function isFeatured(name: string) {
  return profiles.some(profile => matches(profile, name))
}

// 기본 소개는 앱에 두고, 등록된 약력과 연락처는 같은 사람의 카드에 모은다.
export type FeaturedProfile = Profile & { records: DeveloperData[] }

export function groupProfiles(developers: DeveloperData[]) {
  const featured: FeaturedProfile[] = profiles.map(profile => ({ ...profile, records: [] }))
  const others: DeveloperData[] = []
  for (const developer of developers) {
    const match = featured.find(p => matches(p, developer.name))
    if (match) match.records.push(developer)
    else others.push(developer)
  }
  return { featured, others }
}

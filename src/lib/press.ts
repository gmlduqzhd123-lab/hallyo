import { safeArticleUrl } from './article-url'
import sources from '@/data/press-sources.json'
import { topics, type Topic } from '@/data/press-topics'

export type Article = typeof sources[number]
export const pressSource = '여수한려초등학교 수영부 보도자료 원문과 기사 모음 · 2026. 12. 22. 기준'
export const releaseByPage: Record<number, string> = {
  4: '여수한려초등학교', 5: '전남광주통합특별시교육청', 6: '전라남도교육청',
  7: '여수교육지원청', 8: '여수한려초등학교', 9: '여수교육지원청', 10: '여수교육지원청',
}
export function issuer(source: Article) {
  return source.releasePage ? releaseByPage[source.releasePage] : ''
}
export const pressYears = [...new Set(sources.map(s => s.published.slice(0, 4)))].sort().reverse()
export const outlets = [...new Set(sources.map(s => s.outlet))].sort((a, b) => a.localeCompare(b, 'ko'))

export const emptyPressFilters = { year: '', category: '', outlet: '', q: '', official: '' }
export type PressFilters = typeof emptyPressFilters
export type PressGroup = Topic & { articles: Article[] }

export function readFilters(params: Pick<URLSearchParams, 'get'>): PressFilters {
  return {
    year: params.get('year') || '', category: params.get('category') || '',
    outlet: params.get('outlet') || '', q: params.get('q') || '',
    official: params.get('official') === '1' ? '1' : '',
  }
}

export function pressQuery(filters: PressFilters) {
  const search = new URLSearchParams(Object.entries(filters).filter(([, value]) => value))
  return search.size ? '?' + search.toString() : ''
}

function compact(value: string) {
  return value.toLowerCase().replace(/[\s·-]/g, '').replace(/(?:전국)?소년(?:체육대회|체전)|전국소체/g, '소체')
}

export const archive: PressGroup[] = topics.map(topic => ({
  ...topic, articles: sources.filter(s => s.topic === topic.id),
}))

export function searchPress(filters: PressFilters) {
  const q = compact(filters.q)
  return archive.flatMap(group => {
    if (filters.category && group.category !== filters.category) return []
    const allMatch = !q || compact(group.title + ' ' + group.summary).includes(q)
    const articles = group.articles.filter(a =>
      (!filters.year || a.published.slice(0, 4) === filters.year) &&
      (!filters.official || a.releasePage) &&
      (!filters.outlet || a.outlet === filters.outlet) &&
      (allMatch || compact([a.title, a.outlet, issuer(a), String(a.no).padStart(3, '0')].join(' ')).includes(q))
    )
    return articles.length ? [{ ...group, articles }] : []
  })
}

export function featured(group: PressGroup) {
  return group.articles.find(a => a.releasePage) ?? group.articles.find(a => a.url.startsWith('https://')) ?? group.articles[0]
}

export function pressPeriod(articles: Article[]) {
  const years = [...new Set(articles.map(a => a.published.slice(0, 4)))].sort()
  return years.length === 1 ? years[0] : years[0] + '–' + years[years.length - 1]
}

export function pressStats(articles: Article[]) {
  const alumni = articles.filter(a => a.topic >= 50).length
  return {
    total: articles.length, alumni, team: articles.length - alumni,
    topics: new Set(articles.map(a => a.topic)).size,
    media: new Set(articles.map(a => a.outlet)).size,
    releases: articles.filter(a => a.releasePage).length,
  }
}

// Keep all identifying query parameters. A publisher move or a changed path
// is only a candidate for review, never an automatic replacement.
function articleKey(value: string, moved = false) {
  const url = new URL(value)
  let host = url.host.replace(/^(m|www)\./, '')
  let path = url.pathname.replace(/\/$/, '')
  if (moved) {
    if (host === 'jnedu.kr') host = 'jngjedu.kr'
    if (host === 'view.asiae.co.kr') host = 'asiae.co.kr'
    if (host === 'jnnews.co.kr' && path === '/m/view.php') path = '/news/view.php'
    if (host === 'newsprime.co.kr' && path === '/section_view.html') path = '/news/article'
  }
  const query = new URLSearchParams([...url.searchParams].filter(([key]) => !key.startsWith('utm_')))
  query.sort()
  return host + path + '?' + query
}

const canonical = new Map(sources.map(s => [articleKey(s.url), s]))
const relocated = new Map(sources.map(s => [articleKey(s.url, true), s]))
const separate = new Map([
  [articleKey('https://www.dailyculture.kr/1710585'), 13],
  [articleKey('https://www.gymtoday.net/news/articleView.html?idxno=2965'), 33],
])

export function matchArticle(raw: string) {
  const url = safeArticleUrl(raw)
  if (!url) return null
  const key = articleKey(url)
  const match = canonical.get(key)
  if (match) return { kind: raw === match.url ? '주소 일치' : '주소 표기 차이', topic: match.topic, source: match }
  const candidate = relocated.get(articleKey(url, true))
  if (candidate) return { kind: '주소 변경 후보', topic: candidate.topic, source: candidate }
  const related = separate.get(key)
  return related ? { kind: '별도 출처', topic: related, source: null } : null
}

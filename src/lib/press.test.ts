import { describe, expect, it } from 'vitest'
import sources from '@/data/press-sources.json'
import { archive, emptyPressFilters, featured, issuer, matchArticle, pressQuery, pressStats, readFilters, searchPress } from './press'
import { topicsForMeet } from './press-meets'
import { safeArticleUrl } from './article-url'
import { pressByOutlet, yearlyPress } from './press-report'
import { awards } from './awards'

describe('보도 기사 모음 2026.12.22 판', () => {
  it('번호와 원문은 고유하며 보도자료 7건도 전체 292건에 포함된다', () => {
    expect(sources.map(a => a.no)).toEqual(Array.from({ length: 292 }, (_, i) => i + 1))
    expect(new Set(sources.map(a => a.url)).size).toBe(292)
    expect(pressStats(sources)).toEqual({ total: 292, team: 269, alumni: 23, topics: 55, media: 121, releases: 7 })
    expect(archive.flatMap(group => group.articles)).toEqual(sources)
    expect(archive.filter(g => g.category === '동문')).toHaveLength(6)
    for (const group of archive) {
      expect(group.articles.length).toBeGreaterThan(0)
      expect(group.articles.every(a => safeArticleUrl(a.url))).toBe(true)
      expect(group.related?.every(id => id !== group.id && archive.some(t => t.id === id)) ?? true).toBe(true)
      if (group.articles.some(issuer)) expect(issuer(featured(group))).toBeTruthy()
    }
  })

  it('동일 매체의 원문 번호를 보존하고 이전 주소는 확인 후보로만 분류한다', () => {
    for (const source of sources) expect(matchArticle(source.url)?.source?.no).toBe(source.no)
    expect(matchArticle('https://www.namdonews.com/news/articleView.html?idxno=909824&utm_source=archive')?.kind).toBe('주소 표기 차이')
    expect(matchArticle('https://www.jnedu.kr/news/articleView.html?idxno=80833')).toMatchObject({ topic: 22, kind: '주소 변경 후보' })
    expect(matchArticle('https://www.asiae.co.kr/article/2015042312524843109')).toMatchObject({ topic: 36, kind: '주소 변경 후보' })
    expect(matchArticle('https://www.gymtoday.net/news/articleView.html?idxno=2965')).toMatchObject({ topic: 33, source: null })
    expect(matchArticle('https://example.org/news/articleView.html?idxno=80833')).toBeNull()
    expect(matchArticle('https://www.jnedu.kr/news/articleView.html?idxno=0')).toBeNull()
    for (const url of ['javascript:alert(1)', 'data:text/html,abc', 'invalid', 'https://user@example.org/']) expect(safeArticleUrl(url)).toBeNull()
  })

  it('필터를 함께 적용하고 검색 링크를 복원한다', () => {
    const filters = { ...emptyPressFilters, q: '회 장배', year: '2026' }
    expect(readFilters(new URLSearchParams(pressQuery(filters)))).toEqual(filters)
    const relay = searchPress(filters)
    expect(relay).toHaveLength(1)
    expect(relay[0].articles).toHaveLength(10)
    expect(featured(relay[0]).no).toBe(20)
    expect(searchPress({ ...filters, official: '1', outlet: '전남광주교육통' })[0].articles).toHaveLength(1)
    expect(searchPress({ ...filters, category: '동문' })).toHaveLength(0)
    expect(searchPress({ ...emptyPressFilters, q: '소년체전', year: '2025' }).flatMap(g => g.articles)).toHaveLength(26)
    expect(searchPress({ ...emptyPressFilters, official: '1' }).flatMap(g => g.articles)).toHaveLength(7)
    expect(searchPress({ ...emptyPressFilters, year: '2009' })[0].articles).toHaveLength(2)
  })

  it('출전 전망과 결과를 연결하고 다른 회차·선발전은 제외한다', () => {
    expect(topicsForMeet(2025, '제54회 전국소년체육대회(경영)')).toEqual([13, 14])
    expect(topicsForMeet(2026, '제55회 전국소년체육대회 도대표 선발전')).toEqual([])
    expect(topicsForMeet(2026, '제54회 전국소년체육대회')).toEqual([])
    expect(topicsForMeet(2025, '제74회 회장배 전국수영대회(제106회 전국체육대회 프레대회)')).toEqual([8])
    expect(awards.filter(a => topicsForMeet(a.year, a.meet).includes(33))).toHaveLength(4)
    expect(awards.filter(a => topicsForMeet(a.year, a.meet).includes(3))).toHaveLength(0)
    expect(awards).toHaveLength(470)
  })

  it('연도별·매체별 합계와 원문의 발행 연도가 일치한다', () => {
    const years = yearlyPress(sources)
    expect(years).toHaveLength(16)
    expect(years[0]).toMatchObject({ year: '2026', total: 63, team: 62, alumni: 1, releases: 2 })
    expect(years.find(y => y.year === '2024')?.total).toBe(77)
    expect(years.reduce((n, row) => n + row.total, 0)).toBe(292)
    expect(pressByOutlet(sources).reduce((n, row) => n + row.total, 0)).toBe(292)
  })
})

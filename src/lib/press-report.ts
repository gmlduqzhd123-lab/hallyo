import { issuer, pressPeriod, pressSource, pressStats, pressYears, type Article, type PressFilters, type PressGroup } from './press'

export const pressReportTitle = '여수한려초등학교 수영부 보도 실적'
export const pressReportNote = '발행일 기준 · 보도자료는 전체 기사 수에 포함 · 같은 대회의 매체별 보도는 각각 1건으로 집계'

export function reportScope(filters: PressFilters) {
  return [filters.year && filters.year + '년', filters.category, filters.outlet,
    filters.q.trim() && '검색어 ‘' + filters.q.trim() + '’', filters.official && '보도자료만'].filter(Boolean).join(' · ') || '전체 수록분'
}

export function yearlyPress(articles: Article[]) {
  return pressYears.flatMap(year => {
    const rows = articles.filter(a => a.published.startsWith(year))
    return rows.length ? [{ year, ...pressStats(rows) }] : []
  })
}

export function pressByOutlet(articles: Article[]) {
  const outlets = [...new Set(articles.map(a => a.outlet))]
  return outlets.map(outlet => ({ outlet, ...pressStats(articles.filter(a => a.outlet === outlet)) }))
    .sort((a, b) => b.total - a.total || a.outlet.localeCompare(b.outlet, 'ko'))
}

export async function savePressBook(groups: PressGroup[], filters: PressFilters) {
  const { utils, writeFile } = await import('xlsx')
  const book = utils.book_new()
  const articles = groups.flatMap(g => g.articles)
  const total = pressStats(articles)
  function add(name: string, table: (string | number)[][], widths: number[]) {
    const sheet = utils.aoa_to_sheet(table)
    sheet['!cols'] = widths.map(wch => ({ wch }))
    if (name !== '개요') sheet['!autofilter'] = { ref: sheet['!ref']! }
    utils.book_append_sheet(book, sheet, name)
    return sheet
  }
  add('개요', [
    [pressReportTitle], [pressSource], [pressReportNote], ['범위 · ' + reportScope(filters)], [],
    ['기사 수', total.total], ['수영부', total.team], ['동문', total.alumni], ['주제', total.topics],
    ['매체·기관', total.media], ['보도자료', total.releases],
    ['학교·교육기관 보도자료는 공공누리 제2유형입니다. 출처를 표시하고 상업적 이용을 피해주세요.'],
    ['기사 제목 일부는 개인 이름 등을 제외해 요약했습니다. HTTP 링크는 암호화되지 않습니다.'],
  ], [104, 14])
  add('연도별', [
    ['발행 연도', '기사 수', '수영부', '동문', '주제 수', '매체·기관', '보도자료'],
    ...yearlyPress(articles).map(y => [y.year, y.total, y.team, y.alumni, y.topics, y.media, y.releases]),
  ], [16, 14, 14, 14, 14, 16, 14])
  add('주제별', [
    ['발행 연도', '분류', '주제', '기사 수', '매체·기관', '보도자료', '주제 요약'],
    ...groups.map(g => {
      const totals = pressStats(g.articles)
      return [pressPeriod(g.articles), g.category, g.title, totals.total, totals.media, totals.releases, g.summary]
    }),
  ], [16, 16, 52, 11, 14, 14, 116])
  add('매체별', [
    ['매체·기관', '기사 수', '수영부', '동문', '주제 수', '보도자료'],
    ...pressByOutlet(articles).map(o => [o.outlet, o.total, o.team, o.alumni, o.topics, o.releases]),
  ], [32, 14, 14, 14, 14, 14])
  const list = add('기사 목록', [
    ['기사 번호', '발행일', '매체·기관', '주제', '기사 제목 또는 요약', '자료 쪽', '보도자료 발행처', '원문 쪽', '원문 주소'],
    ...groups.flatMap(g => g.articles.map(a => [a.no, a.published, a.outlet, g.title, a.title, a.page, issuer(a), a.releasePage ?? '', a.url])),
  ], [13, 17, 28, 50, 80, 12, 34, 11, 68])
  articles.forEach((a, i) => utils.cell_set_hyperlink(list['I' + (i + 2)], a.url))
  writeFile(book, '한려초_수영부_보도실적_' + (filters.year || '전체연도') + '.xlsx')
}

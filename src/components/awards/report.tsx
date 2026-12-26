import { useState } from 'react'
import { FileSpreadsheet, Printer } from 'lucide-react'
import { toast } from 'sonner'
import { filterLabel, groupAwards, isFinal, period, source, summarize, type Award, type Filters, type Group } from '@/lib/awards'

type Props = { rows: Award[]; filters: Filters }
const groups: Group[] = ['연도별', '종목별', '대회별']
const columns = ['합계', '1위', '2위', '3위', '특별상', '개인전', '단체전']
const values = (s: ReturnType<typeof summarize>) => [s.total, ...s.counts, s.individual, s.team]
const notes = '2019~2020년 미수록 · 단체전은 팀당 1건 · 최우수선수는 특별상 1건으로 집계'
const title = '여수한려초등학교 수영부 수상 실적'

function reportTable(rows: Award[], by: Group, detail = false) {
  const body = groupAwards(rows, by, detail).map(g => [g.label, ...values(g)])
  return [[detail ? '종목·거리별' : by, ...columns], ...body]
}

async function exportExcel({ rows, filters }: Props) {
  const { utils, writeFile } = await import('xlsx')
  const book = utils.book_new()
  const add = (name: string, table: (string | number)[][], width: number) => {
    const sheet = utils.aoa_to_sheet(table)
    sheet['!cols'] = [{ wch: width }, ...columns.map(() => ({ wch: 12 }))]
    if (name !== '개요') sheet['!autofilter'] = { ref: 'A1:H' + table.length }
    utils.book_append_sheet(book, sheet, name)
  }
  const result = summarize(rows)
  add('개요', [[title], [source], ['수록 연도 · ' + period], ['조회 조건 · ' + filterLabel(filters)], [notes], [],
    ['구분', ...columns], [result.meets + '개 대회', ...values(result)],
    ['전국소년체육대회 본선 (선발전 제외)', ...values(summarize(rows.filter(isFinal)))]], 54)
  for (const by of groups) add(by, reportTable(rows, by), by === '대회별' ? 86 : 18)
  add('종목·거리별', reportTable(rows, '종목별', true), 26)
  writeFile(book, '한려초_수영부_수상실적_' + (filters.year || '전체연도') + '.xlsx')
}

export function ReportActions(props: Props) {
  const [busy, setBusy] = useState(false)
  async function download() {
    setBusy(true)
    try {
      await exportExcel(props)
    } catch {
      toast.error('엑셀 파일을 만들지 못했습니다. 다시 시도해 주세요.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="flex flex-wrap gap-2 items-center">
      <span className="text-sm text-slate-600 mr-auto">보고서 · {filterLabel(props.filters)}</span>
      <button className="utility text-primary" onClick={() => window.print()}><Printer size={16} />인쇄 / PDF 저장</button>
      <button className="utility text-emerald-800 disabled:opacity-60" onClick={download} disabled={busy}>
        <FileSpreadsheet size={16} />{busy ? '생성 중…' : '엑셀 저장'}
      </button>
    </div>
  )
}

export function PrintReport({ rows, filters }: Props) {
  const total = summarize(rows)
  const finals = summarize(rows.filter(isFinal))
  return (
    <article className="award-print hidden print:block">
      <h1>{title}</h1>
      <p>{filterLabel(filters)} · {total.meets}개 대회</p>
      <div className="totals">
        <strong>수상 {total.total}건</strong> · 1위 {total.counts[0]} · 2위 {total.counts[1]} · 3위 {total.counts[2]} · 특별상 {total.counts[3]}
        <br />개인전 {total.individual}건 · 단체전 {total.team}건 · 전국소년체육대회 본선 {finals.total}건 (선발전 제외)
      </div>
      {groups.map(by => {
        const [head, ...body] = reportTable(rows, by)
        return <section key={by} className={by === '대회별' && total.meets > 12 ? 'break-before-page' : ''}>
          <h2>{by} 실적</h2>
          <table>
            <thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{body.map(line => <tr key={line[0]}>{line.map((n, i) => <td key={i}>{n}</td>)}</tr>)}</tbody>
          </table>
        </section>
      })}
      <p>{source} · 수록 연도 {period}<br />{notes}</p>
    </article>
  )
}

import './print.css'
import { AwardExplorer } from '@/components/awards/explorer'
import { awards, years } from '@/lib/awards'

export default async function AwardsPage({ searchParams }: {
  searchParams: Promise<{ year?: string; scope?: string; meet?: string }>
}) {
  const params = await searchParams
  const year = params.year && years.includes(params.year) ? params.year : ''
  const scope = params.scope === '본선' ? params.scope : ''
  const meet = awards.find(a => a.meet === params.meet && String(a.year) === year)?.meet ?? ''
  return <AwardExplorer key={year + scope + meet} year={year} scope={scope} meet={meet} />
}

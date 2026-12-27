import { Building, ExternalLink, MapPin, Phone, Utensils } from 'lucide-react'
import { splitPlan } from '@/lib/plan-format'
import type { Place, Schedule } from '@/types/database'

type Tab = 'accommodations' | 'restaurants'

export function PlanDetails({ schedule, onSelect }: { schedule: Schedule; onSelect: (tab: Tab) => void }) {
  const { notes, rows } = splitPlan(schedule.description)
  const meals = rows.filter(r => r.key === '식사')
  const hotels = schedule.accommodations?.length ?? 0
  const restaurants = schedule.restaurants?.length ?? 0
  return <>
    {notes && <p className="text-slate-500 text-base md:text-lg break-keep whitespace-pre-line leading-relaxed [overflow-wrap:anywhere]">{notes}</p>}
    {rows.length > 0 && <section className="mt-5 border-t border-slate-100 pt-5 break-keep [overflow-wrap:anywhere]">
      <h2 className="text-lg text-accent-navy">학교 참가계획</h2>
      <dl className="mt-3 space-y-2 text-sm sm:text-base leading-relaxed">
        {rows.filter(r => r.key !== '식사').map(({ key, value }, i) =>
          <div key={i} className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-2">
            <dt className="text-slate-500">{key}</dt>
            <dd className={key === '인원' ? 'text-primary' : 'text-slate-700'}>{value}</dd>
          </div>)}
      </dl>
      {meals.length > 0 && <details className="mt-4 bg-slate-50 rounded-2xl p-4 text-sm">
        <summary className="cursor-pointer text-primary">날짜별 식사 일정</summary>
        <p className="mt-3 text-slate-500">계획서에 적힌 시간대이며 이동이나 휴식이 포함될 수 있습니다.</p>
        <ul className="mt-2 divide-y divide-slate-200">
          {meals.map(({ value }, i) => <li key={i} className="py-2 flex flex-wrap gap-x-3 gap-y-1">
            {value.split(/ {2,}/).map((part, j) => <span key={j}>{part}</span>)}
          </li>)}
        </ul>
      </details>}
    </section>}
    {(hotels > 0 || restaurants > 0) && <div className="mt-4 flex flex-wrap gap-2">
      {hotels > 0 && <button type="button" className="utility gap-2 text-primary" onClick={() => onSelect('accommodations')}>
        <Building size={17} aria-hidden />숙소 {hotels}곳
      </button>}
      {restaurants > 0 && <button type="button" className="utility gap-2 text-primary" onClick={() => onSelect('restaurants')}>
        <Utensils size={17} aria-hidden />식당 {restaurants}곳
      </button>}
    </div>}
  </>
}

export function PlaceContact({ place }: { place: Place }) {
  const map = place.link && /^https?:\/\//i.test(place.link) ? place.link
    : 'https://map.naver.com/p/search/' + encodeURIComponent(place.address || place.name)
  const phone = place.contact?.replace(/[\s()-]/g, '')
  return <div className="space-y-3 text-sm">
    <p className="flex items-start gap-2 text-slate-600">
      <MapPin className="w-4 h-4 shrink-0 mt-0.5" aria-hidden />{place.address}
    </p>
    <div className="flex flex-wrap gap-2 items-center">
      {phone && /^\+?\d{7,15}$/.test(phone)
        ? <a href={'tel:' + phone} className="utility gap-2 text-primary"><Phone size={16} aria-hidden />{place.contact}</a>
        : place.contact && <span className="text-slate-600">{place.contact}</span>}
      <a href={map} target="_blank" rel="noopener noreferrer" className="utility gap-2 text-primary">
        지도 보기 <ExternalLink size={15} aria-hidden />
      </a>
    </div>
  </div>
}

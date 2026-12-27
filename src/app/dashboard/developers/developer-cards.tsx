import { useId, useState } from 'react'
import { ArrowUpRight, ChevronDown, Edit2, Trash2, User } from 'lucide-react'
import { photoSrc } from '@/lib/storage'
import { groupProfiles, type DeveloperData, type FeaturedProfile, type ProfileItem, type ProfileLink } from './profiles'

type Controls = {
  onEdit: (dev: DeveloperData) => void
  onDelete: (dev: DeveloperData) => void
}

function Links({ name, links }: { name: string; links: ProfileLink[] }) {
  if (!links.length) return null
  return (
    <ul aria-label={`${name} 관련 링크`} className="grid grid-cols-2 gap-2 @min-[20rem]:flex @min-[20rem]:flex-wrap">
      {links.map(link => (
        <li key={link.label}>
          <a href={link.href} target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-10 w-full items-center justify-center rounded-full border border-[#efc8aa] bg-[#fff7eb] px-3 text-sm text-[#972d19] transition-colors hover:bg-orange-100">
            {link.label}<span className="sr-only"> (새 탭)</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

function Highlights({ items }: { items: ProfileItem[] }) {
  return (
    <dl className="text-sm leading-relaxed sm:text-[15px]">
      {items.map(item => (
        <div key={item.label} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2 border-t border-[#eedfcf] py-2 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-3">
          <dt className="text-[#a3311b]">
            {item.href ? (
              <a href={item.href} target="_blank" rel="noopener noreferrer" className="-my-2 flex items-start gap-0.5 py-2 underline-offset-4 hover:underline">
                {item.label}<ArrowUpRight aria-hidden="true" className="mt-1 size-3.5 shrink-0" />
                <span className="sr-only"> (새 탭)</span>
              </a>
            ) : item.label}
          </dt>
          <dd className="text-stone-700">
            {item.description}
            {item.note && <small className="block text-xs leading-5 text-stone-500">{item.note}</small>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function RegisteredInfo({ dev, controls }: { dev: DeveloperData; controls?: Controls }) {
  const links: ProfileLink[] = []
  if (dev.youtube_url) links.push({ label: '유튜브', href: dev.youtube_url })
  if (dev.blog_url) links.push({ label: '블로그', href: dev.blog_url })
  if (dev.instagram_url) links.push({ label: '인스타그램', href: dev.instagram_url })
  if (dev.github_url) links.push({ label: 'GitHub', href: dev.github_url })
  if (dev.email) links.push({ label: '이메일', href: 'mailto:' + dev.email })

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        {dev.photo_url
          ? <img src={photoSrc(dev.photo_url)} alt="" width={64} height={64} className="size-16 shrink-0 rounded-full object-cover" />
          : <User aria-hidden="true" className="size-14 rounded-full bg-orange-50 p-3 text-orange-800" />}
        <div>
          <h3 className="text-lg">{dev.name}</h3>
          {dev.role && <p className="text-sm text-[#a3311b]">{dev.role}</p>}
        </div>
      </div>
      {dev.bio && <p>{dev.bio}</p>}
      {controls && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="utility" onClick={() => controls.onEdit(dev)}><Edit2 size={15} />수정</button>
          <button type="button" className="utility text-rose-700" onClick={() => controls.onDelete(dev)}><Trash2 size={15} />삭제</button>
        </div>
      )}
      <Links name={dev.name} links={links} />
      {dev.introduction && <p className="whitespace-pre-line text-sm leading-6 text-stone-700">{dev.introduction}</p>}
    </div>
  )
}

const card = '@container flex min-w-0 flex-col rounded-[20px] border border-[#ead7c4] bg-[#fffdf9] p-4 text-stone-800 shadow-sm sm:p-6'

function ProfileCard({ profile, controls }: { profile: FeaturedProfile; controls?: Controls }) {
  const [open, setOpen] = useState<'more' | 'records' | null>(null)
  const id = useId()
  return (
    <article aria-labelledby={id} className={card}>
      <div className="flex items-center gap-3 sm:gap-4">
        <img src={profile.portrait} width={96} height={96} alt=""
          className="size-[72px] shrink-0 rounded-full border-2 border-[#ffa77b] bg-white p-0.5 sm:size-24" />
        <div>
          <h2 id={id} className="flex flex-wrap items-baseline gap-x-2 text-2xl">
            {profile.name}<span className="text-sm text-stone-500">{profile.alias}</span>
          </h2>
          <p className="mt-1 text-[15px] leading-snug text-[#a3311b] sm:text-lg">{profile.tagline}</p>
        </div>
      </div>

      <p className="mt-4 text-[15px] leading-relaxed text-stone-700 sm:text-base">{profile.summary}</p>
      <h3 className="mb-1 mt-4 text-base sm:text-lg">{profile.heading}</h3>
      <Highlights items={profile.items} />

      <div className="flex flex-wrap items-center justify-between gap-x-2 text-sm">
        {profile.more && (
          <button type="button" className="flex min-h-11 items-center gap-1 text-[#a3311b] hover:underline"
            aria-expanded={open === 'more'} aria-controls={id + '-more'} onClick={() => setOpen(open === 'more' ? null : 'more')}>
            {open === 'more' ? '이력 접기' : `이력 ${profile.more.length}개 더 보기`}
            <ChevronDown aria-hidden="true" size={16} className={open === 'more' ? 'rotate-180' : ''} />
          </button>
        )}
        {profile.records.length > 0 && (
          <button type="button" className="flex min-h-11 items-center gap-1 text-stone-600 hover:underline"
            aria-expanded={open === 'records'} aria-controls={id + '-records'} onClick={() => setOpen(open === 'records' ? null : 'records')}>
            {open === 'records' ? '상세 정보 접기' : '상세 약력·연락처'}
            <ChevronDown aria-hidden="true" size={16} className={open === 'records' ? 'rotate-180' : ''} />
          </button>
        )}
      </div>
      {profile.more && <div hidden={open !== 'more'} id={id + '-more'}><Highlights items={profile.more} /></div>}
      <div hidden={open !== 'records'} id={id + '-records'} className="space-y-5 border-t border-[#eedfcf] pt-4">
        {open === 'records' && profile.records.map(dev => <RegisteredInfo key={dev.id} dev={dev} controls={controls} />)}
      </div>

      <div className="mt-auto space-y-3 pt-5">
        <a href={profile.catalog} target="_blank" rel="noopener noreferrer"
          className="flex min-h-11 items-center justify-center gap-1 rounded-full border border-[#ffb68c] bg-linear-to-b from-orange-50 to-orange-100 px-4 text-[15px] shadow-[0_2px_0_#f3ad84] transition-colors hover:to-orange-200">
          <span className="sr-only">{profile.name}이 </span>만든 앱 {profile.appCount}개 보기
          <ArrowUpRight aria-hidden="true" size={16} /><span className="sr-only"> (새 탭)</span>
        </a>
        <Links name={profile.name} links={profile.links} />
      </div>
    </article>
  )
}

export default function DeveloperCards({ developers, controls }: { developers: DeveloperData[]; controls?: Controls }) {
  const { featured, others } = groupProfiles(developers)
  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-4 has-[[aria-expanded=true]]:items-start @min-[45rem]:grid-cols-2">
        {featured.map(profile => <ProfileCard key={profile.name} profile={profile} controls={controls} />)}
        {others.map(dev => (
          <article key={dev.id} className={card}>
            <RegisteredInfo dev={dev} controls={controls} />
          </article>
        ))}
      </div>
    </div>
  )
}

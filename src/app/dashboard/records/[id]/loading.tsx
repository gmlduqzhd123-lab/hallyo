import Link from 'next/link'
import { ArrowLeft, LoaderCircle } from 'lucide-react'

export default function LoadingAthleteRecords() {
  return (
    <div className="space-y-6">
      <Link href="/dashboard/records" scroll={false} className="inline-flex items-center gap-2 font-bold text-slate-500">
        <ArrowLeft size={20} aria-hidden />선수 목록으로 돌아가기
      </Link>
      <div className="panel p-6 flex items-center gap-3 text-primary" role="status">
        <LoaderCircle size={22} className="motion-safe:animate-spin" aria-hidden />
        선수 기록을 불러오고 있어요.
      </div>
    </div>
  )
}

'use client'

import Link from 'next/link'

export default function RecordError({ retry }: { retry: () => void }) {
  return (
    <div className="panel p-5 space-y-4">
      <p role="alert">선수 기록을 불러오지 못했습니다.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="utility text-primary" onClick={retry}>다시 시도</button>
        <Link href="/dashboard/records" scroll={false} className="utility">선수 목록으로 돌아가기</Link>
      </div>
    </div>
  )
}

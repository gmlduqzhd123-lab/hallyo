import { Suspense } from 'react'
import { PressReport } from '@/components/press/report'
import './print.css'

export default function ReportPage() {
  return (
    <Suspense fallback={<p role="status">보도 통계를 불러오고 있습니다.</p>}>
      <PressReport />
    </Suspense>
  )
}

import { Suspense } from 'react'
import { PressCatalog } from '@/components/press/catalog'

export default function NewsArticlesPage() {
  return (
    <Suspense fallback={<p role="status">기사 모음을 불러오고 있습니다.</p>}>
      <PressCatalog />
    </Suspense>
  )
}

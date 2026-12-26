'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/utils/supabase/client'
import { matchArticle } from '@/lib/press'
import { pressRoot } from '@/lib/press-meets'

export function RegisteredLink({ topic }: { topic: number }) {
  const { data } = useQuery({
    queryKey: ['news_articles', 'topics'],
    queryFn: async () => {
      const { data, error } = await createClient().from('news_articles').select('article_url').eq('is_deleted', false)
      if (error) throw error
      return data.map(row => matchArticle(row.article_url)?.topic)
    },
  })
  const count = data?.filter(id => id === topic).length
  if (!count) return null
  return (
    <Link className="utility text-primary" href={pressRoot + '/registered?topic=' + topic}>
      학교에서 등록한 관련 기사 {count}건
    </Link>
  )
}

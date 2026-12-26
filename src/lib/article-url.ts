export function safeArticleUrl(raw: string) {
  try {
    const url = new URL(raw)
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url.href
  } catch { /* A missing or malformed URL is displayed as text. */ }
  return null
}

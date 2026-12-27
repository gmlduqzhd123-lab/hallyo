import { createHash } from 'node:crypto'

export function meetKey(title: string, date: string) {
  return date.slice(0, 4) + '/' + title.replace(/\s/g, '').replace(/\(경영\)$/, '')
}

// 같은 파일을 동시에 저장해도 같은 기본 키가 사용됩니다. 충돌 시 덮어쓰지 않습니다.
export function importId(parts: string[]) {
  const id = createHash('sha256').update(JSON.stringify(parts)).digest('hex')
  return [id.slice(0, 8), id.slice(8, 12), '8' + id.slice(13, 16), 'a' + id.slice(17, 20), id.slice(20, 32)].join('-')
}

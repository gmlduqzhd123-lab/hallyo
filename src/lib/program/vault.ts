import { z } from 'zod'
import { entrySchema, type Entry } from './journal'

// 공유 테이블 설치 전 임시 보관용. 비밀번호와 평문 일지를 웹 저장소에 기록하지 않는다.
const bytes = new TextEncoder()
const version = 'hallyo-program-1'
function encode(raw: Uint8Array) {
  let binary = ''
  for (let i = 0; i < raw.length; i += 8192) binary += String.fromCharCode(...raw.subarray(i, i + 8192))
  return btoa(binary)
}
function decode(raw: string) {
  return Uint8Array.from(atob(raw), c => c.charCodeAt(0))
}
async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const base = await crypto.subtle.importKey('raw', bytes.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

export async function lockEntries(rows: Entry[], password: string) {
  if (password.length < 10) throw Error('보관 암호는 10자 이상으로 정하세요.')
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await derive(password, salt)
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes.encode(JSON.stringify(rows)))
  return JSON.stringify({ version, salt: encode(salt), iv: encode(iv), data: encode(new Uint8Array(data)) })
}
export async function unlockEntries(input: string, password: string) {
  const doc = z.object({
    version: z.literal(version), salt: z.string().length(24), iv: z.string().length(16), data: z.string().max(8000000),
  }).parse(JSON.parse(input))
  const key = await derive(password, decode(doc.salt))
  const result = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(doc.iv) }, key, decode(doc.data))
  const rows = z.array(entrySchema).parse(JSON.parse(new TextDecoder().decode(result)))
  if (new Set(rows.map(e => e.id)).size !== rows.length) throw Error('중복된 일지입니다.')
  return rows
}

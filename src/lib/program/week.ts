import { z } from 'zod'
import { trainingDefaults, week } from './journal'

export const weeklySchema = z.object({
  monday: z.iso.date().refine(d => new Date(d + 'T00:00:00Z').getUTCDay() === 1),
  weeks: z.number().int().min(1).max(8),
  group: z.enum(['기초반', '선수반', '합동']),
  type: z.enum(['정규훈련', '특별훈련', '전지훈련', '지역훈련', '지상훈련']),
  location: z.string().trim().min(1).max(100),
  days: z.array(z.object({
    active: z.boolean(), intensity: z.enum(['약', '중', '강']), exercise: z.string().trim().max(300),
  })).length(5).refine(days => days.some(d => d.active) && days.every(d => !d.active || d.exercise)),
})
export type Weekly = z.infer<typeof weeklySchema>
export function addDays(ymd: string, offset: number) {
  const d = new Date(ymd + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + offset)
  return d.toISOString().slice(0, 10)
}
export function defaultWeek(start: string): Weekly {
  const monday = addDays(start, (8 - new Date(start + 'T00:00:00Z').getUTCDay()) % 7)
  return {
    monday, weeks: 1, group: '기초반', type: '정규훈련', location: '진남수영장',
    days: week.map((_, i) => {
      const defaults = trainingDefaults(addDays(monday, i))
      return { active: true, intensity: defaults.intensity as '약' | '중' | '강', exercise: defaults.technique }
    }),
  }
}
export function trainingDates(plan: Weekly) {
  return Array.from({ length: plan.weeks }, (_, w) =>
    plan.days.flatMap((d, i) => d.active ? [{
      date: addDays(plan.monday, w * 7 + i), type: 'training' as const, location: plan.location,
      title: [plan.group, plan.type, d.intensity].join(' · '), description: d.exercise,
    }] : [])).flat()
}

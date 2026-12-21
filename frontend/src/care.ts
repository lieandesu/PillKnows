import type { CabinetItem } from './types'
import { nameOf } from './knowledge'

export interface Schedule {
  instructions: string
  times: string[]
  days: number[]
  start: string
  end: string
  remind: boolean
}

export interface Supply {
  expiry: string
  stock?: { count: number; unit: string; perUse: number; low: number; since: string; batch: string }
}

export type Entry = CabinetItem & { plan?: Schedule; supply?: Supply }
export type Status = 'Taken' | 'Skipped' | 'Missed'
export interface RecordItem {
  medicineId: string
  name: string
  instructions: string
  date: string
  time: string
  status: Status
  recorded: string
  batch?: string
  example: boolean
}
export interface Profile {
  id: string
  name: string
  items: Entry[]
  history: RecordItem[]
}
export interface Care {
  profiles: Profile[]
  active: string
  large: boolean
  notifications: boolean
  revision: number
}

export const uid = () => Date.now() + '-' + Math.random().toString(36).slice(2)
export function newProfile(name: string): Profile {
  return { id: uid(), name, items: [], history: [] }
}

const pad = (n: number) => String(n).padStart(2, '0')
export function localDate(d: Date, offset = 0) {
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 12)
  return [day.getFullYear(), pad(day.getMonth() + 1), pad(day.getDate())].join('-')
}
export const minute = (d: Date) => pad(d.getHours()) + ':' + pad(d.getMinutes())
export const dateText = (date: string) => new Date(date + 'T12:00').toLocaleDateString('en-US',
  { month: 'short', day: 'numeric', year: 'numeric' })
export function timeText(time: string) {
  const [hour, minutes] = time.split(':')
  return (Number(hour) % 12 || 12) + ':' + minutes + (Number(hour) < 12 ? ' AM' : ' PM')
}
export const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export function repeats(plan: Schedule) {
  if (plan.start === plan.end) return 'Once on ' + dateText(plan.start)
  return (plan.days.length === 7 ? 'Daily' : plan.days.map(day => weekdays[day]).join(', '))
    + ' from ' + dateText(plan.start) + (plan.end ? ' through ' + dateText(plan.end) : '')
}

export function scheduled(plan: Schedule, date: string) {
  return date >= plan.start && (!plan.end || date <= plan.end)
    && plan.days.includes(new Date(date + 'T12:00').getDay())
}

export interface Slot {
  medicineId: string
  name: string
  instructions: string
  date: string
  time: string
  example: boolean
  log?: RecordItem
}
export const slotKey = (s: Pick<Slot, 'medicineId' | 'date' | 'time'>) =>
  [s.medicineId, s.date, s.time].join('|')

// Replacing or stopping a plan never removes previous records or duplicates a time already logged.
export function timeline(profile: Profile, date: string): Slot[] {
  const slots = new Map<string, Slot>()
  for (const item of profile.items) {
    const plan = item.plan
    if (!plan || !scheduled(plan, date)) continue
    for (const time of plan.times) {
      const slot = { medicineId: item.id, name: nameOf(item), date, time,
        instructions: plan.instructions, example: item.origin === 'example' || item.sample }
      slots.set(slotKey(slot), slot)
    }
  }
  for (const log of profile.history) {
    if (log.date === date) slots.set(slotKey(log), { ...log, log })
  }
  return [...slots.values()].sort((a, b) => a.time.localeCompare(b.time))
}

export function record(profile: Profile, slot: Slot, status: Status | null, now: Date): Profile {
  const today = localDate(now)
  if (slot.date > today || (slot.date === today && slot.time > minute(now))) return profile
  const key = slotKey(slot)
  const current = timeline(profile, slot.date).find(s => slotKey(s) === key)
  if (!current || current.log?.status === status) return profile
  const history = profile.history.filter(h => slotKey(h) !== key)
  if (status) {
    const stock = profile.items.find(i => i.id === slot.medicineId)?.supply?.stock
    const { medicineId, name, date, time, instructions, example } = current
    const batch = current.log ? current.log.batch : stock && date >= stock.since ? stock.batch : undefined
    history.unshift({ medicineId, name, date, time, instructions, example, status, batch,
      recorded: now.toISOString() })
  }
  return { ...profile, history }
}

// A physical recount starts a new batch. Corrections to older records cannot change the new balance.
export function remaining(item: Entry, profile: Profile) {
  const stock = item.supply?.stock
  if (!stock) return
  const used = profile.history.filter(h => h.medicineId === item.id && h.status === 'Taken'
    && h.batch === stock.batch).length
  return Math.max(0, Number((stock.count - used * stock.perUse).toFixed(4)))
}

export function alerts(item: Entry, profile: Profile, now: Date) {
  const notes: string[] = []
  const stock = item.supply?.stock
  const count = remaining(item, profile)
  if (stock && count !== undefined && count <= stock.low)
    notes.push('Running low · ' + count + ' ' + (count === 1 ? stock.unit.replace(/^(tablet|piece|capsule|unit)s$/i, '$1') : stock.unit) + ' left (estimate)')
  const expiry = item.supply?.expiry
  if (expiry && expiry <= localDate(now, 30)) {
    notes.push((expiry < localDate(now) ? 'Expiration date passed' : 'Expires soon') + ' · ' + dateText(expiry))
  }
  return notes
}

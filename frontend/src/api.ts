import type { Checks, Medicine, ScanResult } from './types'
import { compare } from './catalog'

export const publicDemo = import.meta.env.MODE === 'public-demo'

async function post<T>(
  path: string,
  body: BodyInit,
  headers: HeadersInit,
  signal: AbortSignal,
): Promise<T> {
  const response = await fetch(`/api${path}`, { method: 'POST', body, headers, signal })
  if (!response.ok) {
    const error: { detail?: unknown } | null = await response.json().catch(() => null)
    throw new Error(
      response.status === 502
        ? 'The photo reader could not extract the label. Try a clearer image or enter it manually.'
        : response.status === 503
          ? 'Photo reading is not set up. You can enter the details manually.'
          : typeof error?.detail === 'string'
            ? error.detail
            : 'The PillKnows server is not responding.',
    )
  }
  return response.json() as Promise<T>
}

export function scanPhoto(photo: File, signal: AbortSignal): Promise<ScanResult> {
  if (publicDemo) return import('./browserReader').then(({ read }) => read(photo, signal))
  const form = new FormData()
  form.append('image', photo)
  return post('/scan', form, {}, AbortSignal.any([signal, AbortSignal.timeout(60_000)]))
}

export async function checkMedicine(medicine: Medicine, signal: AbortSignal): Promise<Checks> {
  const local = compare(medicine)
  if (publicDemo) return local
  const server = await post<Checks>(
    '/resolve',
    JSON.stringify(medicine),
    { 'Content-Type': 'application/json' },
    AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
  )
  // Keep server-only uncertainty (e.g. a fuzzy name) alongside field-level catalog gaps.
  const extra = server.flags.filter(f => !local.flags.some(l => l.field === f.field && l.code === f.code)
    && (f.code === 'NAME_UNRESOLVED' || !local.flags.some(l => l.field === f.field)))
  return { ...server, flags: [...local.flags, ...extra], label_source: local.label_source }
}

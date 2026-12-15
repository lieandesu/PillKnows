import type { Flag, Medicine } from './types'

async function post<T>(path: string, body: BodyInit, headers: HeadersInit, signal: AbortSignal): Promise<T> {
  const response = await fetch(`/api${path}`, { method: 'POST', body, headers, signal })
  if (!response.ok) {
    const error: { detail?: unknown } | null = await response.json().catch(() => null)
    throw new Error(
      typeof error?.detail === 'string' ? error.detail : 'The PillTwin server is not responding.',
    )
  }
  return response.json() as Promise<T>
}

export function scanPhoto(photo: File): Promise<Medicine> {
  const form = new FormData()
  form.append('image', photo)
  return post('/scan', form, {}, AbortSignal.timeout(60_000))
}

export async function checkMedicine(medicine: Medicine, signal: AbortSignal): Promise<Flag[]> {
  const result = await post<{ flags: Flag[] }>(
    '/resolve',
    JSON.stringify(medicine),
    { 'Content-Type': 'application/json' },
    AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
  )
  return result.flags
}

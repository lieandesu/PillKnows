import type { Care } from './care'

// Only the Windows launcher inserts this marker. No probing of localhost from the public site.
export const windowsAlarms = Boolean(document.querySelector('meta[name="pillknows-windows"]'))

export function alarmTimes(data: Care) {
  return data.profiles.flatMap(profile => profile.items.flatMap(({ plan }) =>
    plan?.remind ? [{
      start: plan.start,
      end: plan.end || null,
      times: plan.times.map(time => time + ':00'),
      days: plan.days,
    }] : []))
}

export async function syncWindows(data: Care) {
  const key = 'pillknows.windows.owner'
  let owner = localStorage.getItem(key)
  if (!owner) {
    owner = crypto.randomUUID()
    localStorage.setItem(key, owner)
  }
  const alarms = alarmTimes(data)
  const result = await fetch('/windows/alarms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ owner, revision: data.revision, alarms }),
    keepalive: true,
    signal: AbortSignal.timeout(8000),
  })
  if (result.status === 409) return 'Another browser controls Windows alarms. Use the original browser or reset alarms from the PillKnows tray menu.'
  if (result.status === 412) return 'A newer schedule exists. Reload this tab to see the current alarms.'
  if (result.status !== 204) throw new Error('Alarm sync failed')
  return ''
}

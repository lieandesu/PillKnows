import { useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { localDate, minute, timeline, type Care, type Profile } from './care'

export function Reminders({ data, now, view }: { data: Care; now: Date; view: (p: Profile) => void }) {
  const [dismissed, dismiss] = useState('')
  const [failed, setFailed] = useState(false)
  const last = useRef('')
  const day = localDate(now)
  const time = minute(now)
  const due = data.profiles.filter(p => timeline(p, day).some(s =>
    !s.log && s.time === time && p.items.find(i => i.id === s.medicineId)?.plan?.remind))
  const key = day + time + due.map(p => p.id).join(',')
  useEffect(() => {
    if (!data.notifications || !due.length || last.current === key) return
    last.current = key
    try {
      const alert = new Notification('PillKnows', { body: 'A scheduled time has arrived. Open Today to review.', tag: key })
      alert.onclick = () => window.focus()
      alert.onerror = () => setFailed(true)
    } catch { queueMicrotask(() => setFailed(true)) }
  }, [key, due.length, data.notifications])
  if (!due.length || dismissed === key) return null
  return <aside className="reminder panel" role="status">
    <b><Bell size={20}/> Scheduled now</b>
    {due.map(p => <button key={p.id} className="link" onClick={() => view(p)}>View · {p.name}</button>)}
    {failed && <p>Browser alert unavailable.</p>}
    <button className="link" onClick={() => dismiss(key)}>Dismiss</button>
  </aside>
}

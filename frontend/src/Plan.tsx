import { useState, type FormEvent } from 'react'
import { Bell, CalendarPlus, PackageOpen, Pencil, Plus, X } from 'lucide-react'
import { dateText, localDate, remaining, repeats, timeText, uid, weekdays,
  type Entry, type Profile, type Schedule, type Supply } from './care'
import { nameOf, summary } from './knowledge'
import { Notice, Title } from './ui'
import { windowsAlarms } from './windowsAlarms'
import { demoId } from './demo'

type Props = { item: Entry; profile: Profile; save: (item: Entry) => void; cancel: () => void }
const everyDay = [0, 1, 2, 3, 4, 5, 6]

export function PlanSummary({ plan }: { plan: Schedule }) {
  return <div className="planText">
    <b>{plan.times.map(timeText).join(' · ')}</b>
    <p>{plan.instructions}</p>
    <p>{repeats(plan)}</p>
    {plan.remind && <small>{windowsAlarms ? 'Windows alarm requested · Keep the tray app running' : 'Reminders on while the app is open'}</small>}
  </div>
}

export function ManageMedicine({ item, profile, schedule, stock, edit }: {
  item: Entry; profile: Profile; schedule: () => void; stock: () => void; edit: () => void
}) {
  const supply = item.supply
  return <section className="panel stack careTools">
    <h2>Care for {profile.name}</h2>
    {item.plan && <PlanSummary plan={item.plan} />}
    <button className="secondary" onClick={schedule}>
      <CalendarPlus />{item.plan ? 'Manage schedule' : 'Add schedule'}
    </button>
    {supply?.stock && <p>Estimated supply · {remaining(item, profile)} {supply.stock.unit}</p>}
    {supply?.expiry && <p>Expiration · {dateText(supply.expiry)}</p>}
    <button className="secondary" onClick={stock}><PackageOpen />Inventory &amp; expiration</button>
    <button className="link" onClick={edit}><Pencil size={20} />Edit label</button>
  </section>
}

function Identity({ item, profile }: Pick<Props, 'item' | 'profile'>) {
  return <div className="tinted"><b>{profile.name} · {nameOf(item)}</b>
    <p>{summary(item)}</p>
    {(item.origin === 'example' || item.sample) && <p>Example only · For practice</p>}
  </div>
}

export function PlanEditor({ item, profile, save, cancel }: Props) {
  const old = item.plan
  const [instructions, setInstructions] = useState(old?.instructions ?? '')
  const [times, setTimes] = useState(old?.times ?? [''])
  const [start, setStart] = useState(() => old?.start ?? localDate(new Date()))
  const [end, setEnd] = useState(old?.end ?? '')
  const [days, setDays] = useState(old?.days ?? everyDay)
  const [mode, setMode] = useState(old && old.start === old.end ? 'Once' :
    old && old.days.length < 7 ? 'Selected days' : 'Daily')
  const [remind, setRemind] = useState(old?.remind ?? false)
  const [stage, setStage] = useState<'edit' | 'review' | 'stop'>('edit')
  const [problem, setProblem] = useState('')
  const plan: Schedule = {
    instructions: instructions.trim(), times: [...times].sort(), start,
    days: mode === 'Selected days' ? [...days].sort() : everyDay,
    end: mode === 'Once' ? start : end, remind,
  }
  function review(e: FormEvent) {
    e.preventDefault()
    if (!plan.instructions) return setProblem('Copy your existing instructions before continuing.')
    if (!plan.days.length) return setProblem('Select at least one day.')
    if (new Set(times).size !== times.length) return setProblem('Each time must be different.')
    if (plan.end && plan.end < start) return setProblem('Check the end date.')
    if (plan.end && !Array.from({ length: 7 }, (_, i) => localDate(new Date(start + 'T12:00'), i))
      .some(d => d <= plan.end && plan.days.includes(new Date(d + 'T12:00').getDay())))
      return setProblem('The selected days fall outside these dates.')
    setProblem('')
    setStage('review')
    window.scrollTo(0, 0)
  }
  if (stage === 'stop') return <div className="stack">
    <Title>Stop this schedule?</Title>
    <Identity item={item} profile={profile} />
    <p>This removes the timeline and reminders for this schedule. Past records stay in Insights.</p>
    <button className="primary" onClick={() => save({ ...item, plan: undefined })}>Confirm stop</button>
    <button className="link" onClick={() => setStage('edit')}>Keep schedule</button>
  </div>
  if (stage === 'review') return <div className="stack">
    <Title>Check your schedule</Title>
    <Identity item={item} profile={profile} />
    <div className="panel"><PlanSummary plan={plan} /></div>
    <p>Compare these details with your existing instructions. Times use this device’s local clock.
      {old && ' This replaces the previous schedule and keeps your recorded history.'}</p>
    <button className="primary" onClick={() => save({ ...item, plan })}>Confirm schedule</button>
    <button className="secondary" onClick={() => setStage('edit')}>Change details</button>
  </div>
  return <form className="stack careForm" onSubmit={review}>
    <Title>{old ? 'Manage schedule' : 'Add schedule'}</Title>
    <Identity item={item} profile={profile} />
    <p>Copy the instructions and times you already follow. PillKnows won’t choose an amount or time for you.</p>
    <label>Existing instructions
      <textarea required maxLength={500} value={instructions} onChange={e => setInstructions(e.target.value)} />
    </label>
    <label>Repeat
      <select value={mode} onChange={e => setMode(e.target.value)}>
        <option>Daily</option><option>Selected days</option><option>Once</option>
      </select>
    </label>
    {mode === 'Selected days' && <div className="dayChoices" role="group" aria-label="Days of the week">
      {weekdays.map((day, i) => <button type="button" key={day} aria-pressed={days.includes(i)}
        onClick={() => setDays(days.includes(i) ? days.filter(d => d !== i) : [...days, i])}>{day}</button>)}
    </div>}
    <label>Start date<input required type="date" value={start} onChange={e => setStart(e.target.value)} /></label>
    {mode !== 'Once' && <label>End date (optional)
      <input type="date" min={start} value={end} onChange={e => setEnd(e.target.value)} />
    </label>}
    {times.map((time, i) => <div className="between timeRow" key={i}>
      <label>Time {i + 1}<input required type="time" value={time}
        onChange={e => setTimes(times.map((v, j) => i === j ? e.target.value : v))} /></label>
      {times.length > 1 && <button className="icon" type="button" aria-label={'Remove time ' + (i + 1)}
        onClick={() => setTimes(times.filter((_, j) => j !== i))}><X /></button>}
    </div>)}
    <button type="button" className="link" onClick={() => setTimes([...times, ''])}><Plus />Add another time</button>
    {profile.id === demoId ? <p>Demo schedules don’t trigger alarms. Preview a reminder on Today.</p> : <>
    <label className="between"><Bell />Remind me
      <input type="checkbox" checked={remind} onChange={e => setRemind(e.target.checked)} />
    </label>
    <p>{windowsAlarms
      ? 'When you confirm, the Windows tray app saves the dates, days and times on this PC. It can ring with the browser closed while you’re signed in and the PC is awake.'
      : 'Reminders need this app open and running. Browser alerts are optional in Settings.'}</p>
    </>}
    {problem && <Notice title="Check the schedule">{problem}</Notice>}
    <button className="primary">Review schedule</button>
    {old && <button type="button" className="secondary" onClick={() => setStage('stop')}>Stop schedule</button>}
    <button type="button" className="link" onClick={cancel}>Cancel</button>
  </form>
}

export function StockEditor({ item, profile, save, cancel }: Props) {
  const stock = item.supply?.stock
  const [tracking, setTracking] = useState(!!stock)
  const [expiry, setExpiry] = useState(item.supply?.expiry ?? '')
  const [recount, setRecount] = useState(!stock)
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const supply: Supply = { expiry }
    if (tracking) supply.stock = recount ? {
      count: Number(data.get('count')), perUse: Number(data.get('perUse')), low: Number(data.get('low')),
      unit: String(data.get('unit')).trim(), batch: uid(), since: localDate(new Date()),
    } : stock
    save({ ...item, supply })
  }
  return <form className="stack careForm" onSubmit={submit}>
    <Title>Inventory &amp; expiration</Title>
    <Identity item={item} profile={profile} />
    <label>Expiration date (optional)
      <input type="date" value={expiry} onChange={e => setExpiry(e.target.value)} />
    </label>
    <p>Alerts appear within 30 days of this date.</p>
    <label className="between">Track supply
      <input type="checkbox" checked={tracking} onChange={e => setTracking(e.target.checked)} />
    </label>
    {tracking && (recount ? <>
      <p>Start with a physical count. Each new Taken record subtracts the amount you enter here.
        This estimate assumes the same amount each time.</p>
      <label>Counting unit<input name="unit" required pattern=".*\S.*" maxLength={32} defaultValue={stock?.unit} /></label>
      <label>Amount on hand<input name="count" type="number" min="0" step="0.0001" required /></label>
      <label>Amount used per record<input name="perUse" type="number" min="0.0001" step="0.0001" required defaultValue={stock?.perUse} /></label>
      <label>Low supply threshold<input name="low" type="number" min="0" step="0.0001" required defaultValue={stock?.low} /></label>
    </> : <>
      <p>Estimated supply · {remaining(item, profile)} {stock?.unit}. Low at {stock?.low} {stock?.unit}.</p>
      <button type="button" className="secondary" onClick={() => setRecount(true)}>Update count or refill</button>
    </>)}
    <button className="primary">Save inventory</button>
    <button className="link" type="button" onClick={cancel}>Cancel</button>
  </form>
}

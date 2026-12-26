import { useState, type FormEvent } from 'react'
import { Bell, Check, Pencil, Plus, RotateCcw, Settings, Users } from 'lucide-react'
import { newProfile, type Care } from './care'
import { Notice, Title } from './ui'
import { windowsAlarms } from './windowsAlarms'

// Two letters only when another profile starts with the same letter (Me / Mom).
const initials = (name: string, all: { name: string }[]) =>
  (all.filter(p => p.name[0]?.toUpperCase() === name[0]?.toUpperCase()).length > 1 ? name.slice(0, 2) : name[0]).toUpperCase()

type Props = { data: Care; save: (next: Care) => boolean }

export function DemoProfile({ reset }: { reset: () => void }) {
  return <div className="stack">
    <Title>Demo settings</Title>
    <p>Practice with five example labels and a week of fictional records. Changes stay in this tab until you exit or reset the demo.</p>
    <p>Demo schedules won’t trigger alarms. Your personal profiles and reminders stay separate.</p>
    <button className="primary" onClick={reset}><RotateCcw />Reset demo</button>
  </div>
}

export function Profiles({ data, save, settings, startDemo }: Props & { settings: () => void; startDemo: () => void }) {
  const [editing, setEditing] = useState<string>()
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  function submit(e: FormEvent) {
    e.preventDefault()
    const value = name.trim()
    if (!value || data.profiles.some(p => p.id !== editing && p.name.toLowerCase() === value.toLowerCase()))
      return setError('Choose a distinct name for this person.')
    if (editing) {
      if (save({ ...data, profiles: data.profiles.map(p => p.id === editing ? { ...p, name: value } : p) }))
        setEditing(undefined)
    } else {
      const profile = newProfile(value)
      save({ ...data, active: profile.id, profiles: [...data.profiles, profile] })
    }
  }
  return <div className="stack">
    <div className="between"><Title>Care profiles</Title><button className="icon" aria-label="Settings" onClick={settings}><Settings /></button></div>
    <p>Choose whose care you’re managing. Each person has a separate cabinet, schedule and history on this browser.</p>
    {data.profiles.map((p, i) => <div key={p.id} className="between profileLine">
      <button className="row" aria-pressed={p.id === data.active} onClick={() => save({ ...data, active: p.id })}>
        <span className={'thumb tint' + i % 4} aria-hidden="true">{initials(p.name, data.profiles)}</span>
        <span>{p.name}<small>{p.items.length} {p.items.length === 1 ? 'medicine' : 'medicines'}</small></span>
        {p.id === data.active && <Check />}
      </button>
      <button className="icon" aria-label={'Rename ' + p.name} onClick={() => {
        setName(p.name); setEditing(p.id); setError('')
      }}><Pencil size={20}/></button>
    </div>)}
    {editing === undefined ? <button className="primary" onClick={() => {
      setEditing(''); setName(''); setError('')
    }}><Plus />Add profile</button> :
      <form className="panel stack" onSubmit={submit}>
        <label>Profile name<input autoFocus required maxLength={36} autoComplete="off" value={name}
          onChange={e => setName(e.target.value)} /></label>
        {error && <Notice title="Check the name">{error}</Notice>}
        <button className="primary">{editing ? 'Save name' : 'Create profile'}</button>
        <button type="button" className="link" onClick={() => setEditing(undefined)}>Cancel</button>
      </form>}
    <button className="secondary" onClick={startDemo}><Users />Try demo profile</button>
    <button className="secondary" onClick={settings}>Settings &amp; privacy</button>
    <p>Anyone with access to this browser can open all profiles. Use a nickname on shared devices.</p>
  </div>
}

export function Preferences({ data, save }: Props) {
  const [error, setError] = useState('')
  async function toggle() {
    if (data.notifications) return save({ ...data, notifications: false })
    try {
      if ('Notification' in window && await Notification.requestPermission() === 'granted') {
        setError('')
        return save({ ...data, notifications: true })
      }
    } catch { /* The browser may block permission requests. */ }
    setError('Browser alerts are unavailable. In-app reminders still appear while the app is running.')
  }
  return <section className="panel stack">
    <h2>Preferences</h2>
    <label className="between">Larger text
      <input type="checkbox" checked={data.large} onChange={e => save({ ...data, large: e.target.checked })} />
    </label>
    {windowsAlarms ? <div className="stack">
      <h3>Windows alarms</h3>
      <p>Turn on Remind me in a schedule. Keep PillKnows in the Windows tray, stay signed in and keep this PC awake. You can close the browser.</p>
      <p>Only dates, weekdays and times are copied outside the browser. Clearing browser data won’t remove these alarms. To clear them, close PillKnows tabs and choose Reset alarms from the tray icon.</p>
      <p>Right-click the tray icon and choose Test alarm to check your sound.</p>
    </div> : <>
    <button className="secondary" aria-pressed={data.notifications} onClick={toggle}>
      <Bell />{data.notifications ? 'Turn off browser alerts' : 'Enable browser alerts'}
    </button>
    {error && <Notice title="Alerts unavailable">{error}</Notice>}
    <p>Choose reminders on each schedule. This browser must stay open and running. Alerts may be delayed or blocked. Browser alerts omit names and medication details.</p>
    </>}
    <p>Times follow the device clock. Check schedules if you change time zones.</p>
  </section>
}

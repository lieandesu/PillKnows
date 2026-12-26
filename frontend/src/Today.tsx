import { useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Bell, CalendarDays, Check, ChevronRight, CircleAlert, Clock3, PanelsTopLeft, Plus, TriangleAlert, Users } from 'lucide-react'
import { demoId } from './demo'
import { Package } from './Artwork'
import { alerts, dateText, localDate, minute, slotKey, timeline, timeText, weekdays,
  type Entry, type Profile, type Slot, type Status } from './care'
import { nameOf } from './knowledge'

function CalendarArt({ day }: { day: Date }) {
  return <svg className="calendarArt" viewBox="0 0 210 180" aria-hidden="true" fill="none"
    stroke="#194d39" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="102" cy="155" rx="82" ry="12" fill="#aacdb9" stroke="none" />
    <g transform="rotate(7 110 95)">
      <rect x="53" y="34" width="123" height="119" rx="18" fill="#8ec7ac" />
      <rect x="46" y="29" width="123" height="117" rx="17" fill="#fffdf5" />
      <path d="M46 66V46q0-17 17-17h89q17 0 17 17v20Z" fill="#ffcb71"/>
      {[73,141].map(x => <rect key={x} x={x} y="16" width="10" height="27" rx="5" fill="#fcfaf3" />)}
      <text x="108" y="91" fontSize="19" fontWeight="900" textAnchor="middle" stroke="none" fill="#266448">{weekdays[day.getDay()].toUpperCase()}</text>
      <text x="108" y="132" fontSize="46" fontWeight="900" textAnchor="middle" stroke="none" fill="#153f30">{day.getDate()}</text>
    </g>
    <g transform="rotate(-23 46 118)">
      <path d="M22 91Q22 83 30 83H61Q69 83 69 91V140Q69 151 58 151H33Q22 151 22 140Z" fill="#fffdf4" />
      <rect x="21" y="79" width="49" height="14" rx="4" fill="#8ec7ac" />
      <path d="M22 107H69V136H22Z" fill="#398260"/><path d="M45 114V129M38 121H52" stroke="white"/>
    </g>
    <g fill="#ffd68c"><circle cx="164" cy="139" r="20"/><path d="M151 149L177 129" /></g>
    <path d="M13 47Q27 46 28 30Q29 46 42 47Q29 49 28 63Q27 49 13 47M175 89Q184 88 186 78Q187 88 196 89Q187 90 186 100Q184 90 175 89" fill="#fff6d8" strokeWidth="2.5" />
  </svg>
}

export function SupplyAlerts({ profile, open, now }: { profile: Profile; open: (m: Entry) => void; now: Date }) {
  const warnings = profile.items.filter(item => alerts(item, profile, now).length)
  if (!warnings.length) return null
  return <section className="stack"><h2>Supply alerts</h2>
    {warnings.map(item => <button className="row supplyAlert" key={item.id} onClick={() => open(item)}>
      <TriangleAlert /><span><b>{nameOf(item)}</b>
        {alerts(item, profile, now).map(text => <small key={text}>{text}</small>)}</span><ChevronRight />
    </button>)}
  </section>
}

export function LogActions({ slot, log }: { slot: Slot; log: (slot: Slot, status: Status | null) => void }) {
  const [editing, setEditing] = useState(false)
  if (slot.log && !editing) return <div className="between">
    <b className={'result ' + slot.log.status}>{slot.log.status === 'Taken' ? <Check /> : <CircleAlert />}{slot.log.status}</b>
    <button className="link" onClick={() => setEditing(true)}>Correct</button>
  </div>
  return <div className="logActions">
    {(['Taken', 'Skipped', 'Missed'] as const).map(status => <button key={status}
      onClick={() => { log(slot, status); setEditing(false) }}>{status}</button>)}
    {slot.log && <>
      <button onClick={() => { log(slot, null); setEditing(false) }}>Undo record</button>
      <button onClick={() => setEditing(false)}>Cancel</button>
    </>}
  </div>
}

export function Today({ profile, now, open, log, scan, schedule, quick, profiles, startDemo, cabinet, compare }: {
  profile: Profile; now: Date; open: (m: Entry) => void; log: (slot: Slot, status: Status | null) => void
  scan: () => void; schedule: () => void; quick: ReactNode; profiles: () => void
  startDemo: () => void; cabinet: () => void; compare?: () => void
}) {
  const [offset, setOffset] = useState(0)
  const [preview, setPreview] = useState(false)
  const demo = profile.id === demoId
  const today = localDate(now)
  const date = localDate(now, offset)
  const selected = new Date(date + 'T12:00')
  const slots = timeline(profile, date)
  const taken = slots.filter(s => s.log?.status === 'Taken').length
  const missed = slots.filter(s => s.log?.status === 'Missed').length
  const skipped = slots.filter(s => s.log?.status === 'Skipped').length
  const next = slots.find(s => !s.log && (date > today || (date === today && s.time > minute(now))))
  const dateLabel = offset === 0 ? 'Today' : offset === -1 ? 'Yesterday' : offset === 1 ? 'Tomorrow' : weekdays[selected.getDay()]
  const empty = !profile.items.length
  return <div className="stack today">
    <div className="between todayTop">
      <h1>{dateLabel}</h1>
      {!demo && <button className="person" onClick={profiles}><span>{profile.name[0].toUpperCase()}</span>{profile.name}<ChevronRight size={17}/></button>}
    </div>
    <div className="dayBar">
      <button className="icon" aria-label="Previous day" onClick={() => setOffset(offset - 1)}><ArrowLeft /></button>
      <button onClick={() => setOffset(0)}><CalendarDays size={21} />{dateText(date)}{offset !== 0 && ' · Today'}</button>
      <button className="icon" aria-label="Next day" onClick={() => setOffset(offset + 1)}><ArrowRight /></button>
    </div>
    <div className="dayGrid">
      <div className="stack overview">
        <section className="dayCard">
          <div className="dayCaption">
            {empty && !slots.length ? <h2>Understand your medicine.<br /><span className="ink">Manage your care.</span></h2> : <>
              <h2>{taken} of {slots.length} taken</h2>
              <p>{next ? 'Up next · ' + timeText(next.time) : slots.length ? 'No upcoming times' : 'No scheduled times'}</p>
            </>}
          </div>
          <CalendarArt day={selected} />
          {empty && !demo && <button className="demoStart" onClick={startDemo}>
            <Users /><span>Try demo profile<small>5 medicines · 7 days of history</small></span><ChevronRight />
          </button>}
          {!empty && <div className="counts">
            <span><b>{taken}</b> Taken</span><span><b>{skipped}</b> Skipped</span><span><b>{missed}</b> Missed</span>
          </div>}
        </section>
        {demo ? <div className="stack demoActions">
          <button className="primary" onClick={cabinet}><PanelsTopLeft />Open demo cabinet</button>
          {compare && <button className="secondary" onClick={compare}>Compare my labels</button>}
          {preview ? <div className="panel stack" role="status">
            <b>Scheduled now · Demo reminder</b>
            <p>This is a preview. Demo schedules won’t set alarms.</p>
            <button className="link" onClick={() => setPreview(false)}>Dismiss</button>
          </div> : <button className="link" onClick={() => setPreview(true)}><Bell />Preview reminder</button>}
        </div> : quick}
        <SupplyAlerts profile={profile} now={now} open={open} />
      </div>
      <section className="stack scheduleList">
        <div className="between"><h2>Medication timeline</h2>
          {!empty && <button className="solid addLabel" onClick={schedule}><Plus />Add schedule</button>}
        </div>
        {!slots.length && <div className="panel stack firstPlan">
          <span className="thumb"><Clock3 /></span>
          <h3>{empty ? 'Start with a medicine' : 'Nothing scheduled for this day'}</h3>
          <p>{empty ? 'Check a label and save it to your cabinet. Then add times from your existing instructions.'
            : 'Your recorded times and reminders will appear here.'}</p>
          <button className="secondary" onClick={empty ? scan : schedule}>
            <Plus />{empty ? 'Add a medicine' : 'Choose a medicine'}
          </button>
        </div>}
        {slots.map(slot => {
          const item = profile.items.find(i => i.id === slot.medicineId)
          const future = date > today || (date === today && slot.time > minute(now))
          return <article key={slotKey(slot)} className={'timeSlot' + (next === slot ? ' upcoming' : '')}>
            <div className="timeLabel"><Clock3 size={18}/>{timeText(slot.time)}
              {!slot.log && <small>{next === slot ? 'Up next' : future ? 'Upcoming' : 'Unrecorded'}</small>}
            </div>
            <div className="panel stack">
              {item ? <button className="slotMedicine" onClick={() => open(item)}>
                <Package medicine={item}/><b>{slot.name}</b><ChevronRight />
              </button> : <b>{slot.name} · Removed</b>}
              {slot.example && <small>Example only</small>}
              <p>{slot.instructions}</p>
              {(!future || slot.log) && <LogActions slot={slot} log={log} />}
            </div>
          </article>
        })}
        {!!slots.length && <p>Record what happened. An unrecorded time stays open until you update it.</p>}
      </section>
    </div>
  </div>
}

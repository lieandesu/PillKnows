import { useState } from 'react'
import { BookOpen, ChartNoAxesColumn, Download } from 'lucide-react'
import { Connections } from './Map'
import { demoId } from './demo'
import { repeats, remaining, dateText, localDate, slotKey, timeText, type Entry, type Profile, type Status, type Slot } from './care'
import { ingredientGroups, nameOf, summary } from './knowledge'
import { LogActions, SupplyAlerts } from './Today'
import { Title } from './ui'

function download(profile: Profile) {
  const lines = ['PillKnows · ' + profile.name, 'Recorded details only. PillKnows does not give medical advice.', '']
  for (const item of profile.items) {
    lines.push((item.origin === 'example' || item.sample ? 'Example · ' : '') + nameOf(item), summary(item))
    if (item.plan) lines.push(item.plan.instructions, item.plan.times.map(timeText).join(', '), repeats(item.plan))
    if (item.supply?.stock) lines.push('Estimated supply · ' + remaining(item, profile) + ' ' + item.supply.stock.unit)
    if (item.supply?.expiry) lines.push('Expiration · ' + item.supply.expiry)
    lines.push('')
  }
  lines.push('History · scheduled local times')
  for (const h of profile.history)
    lines.push([h.date, h.time, h.example ? 'Example · ' + h.name : h.name, h.status].join(' · '))
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'PillKnows-' + localDate(new Date()) + '.txt'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Insights({ profile, now, log, open, learn, explore, evidence, map }: {
  profile: Profile; now: Date; log: (s: Slot, status: Status | null) => void
  open: (m: Entry) => void; learn: (name: string) => void; explore: () => void; evidence: () => void; map: () => void
}) {
  const [limit, setLimit] = useState(10)
  const demo = profile.id === demoId
  const recent = profile.history.filter(h => h.date >= localDate(now, -6) && h.date <= localDate(now) && (demo || !h.example))
  const tally = (status: Status) => recent.filter(h => h.status === status).length
  return <div className="stack">
    <Title>Insights</Title>
    <h2>{profile.name} · Last 7 days</h2>
    <div className="counts panel">
      <span><b>{tally('Taken')}</b>Taken</span>
      <span><b>{tally('Skipped')}</b>Skipped</span>
      <span><b>{tally('Missed')}</b>Missed</span>
    </div>
    <p>{recent.length ? Math.round(100 * tally('Taken') / recent.length) + '% of recorded times marked taken.' :
      demo ? 'No practice records this week.' : 'No personal records this week.'} {demo
        ? 'Only recorded practice times are included.' : 'Unrecorded times and examples are excluded.'}</p>
    <SupplyAlerts profile={profile} open={open} now={now} />
    {ingredientGroups(profile.items).some(g => g.items.length > 1)
      ? <Connections items={profile.items} open={open} learn={learn} />
      : <><h2>Shared ingredients</h2><p>Connections appear when two saved labels share a recognized ingredient.</p></>}
    <p>Matching names don’t establish interactions or whether medicines can be taken together.</p>
    <button className="secondary" onClick={map}>Explore the example map</button>
    <h2>Medication history</h2>
    {!profile.history.length && <p>Records from Today will appear here.</p>}
    {profile.history.slice(0, limit).map(h => <article className="panel" key={slotKey(h)}>
      <b>{h.example && 'Example · '}{h.name}</b>
      <p>{dateText(h.date)} · {timeText(h.time)}</p>
      <p>{h.instructions}</p>
      <small>Recorded {new Date(h.recorded).toLocaleString()}</small>
      <LogActions slot={{ ...h, log: h }} log={log} />
    </article>)}
    {limit < profile.history.length && <button className="secondary" onClick={() => setLimit(limit + 10)}>Show more records</button>}
    <details><summary><Download />Export this profile</summary>
      <p>This file contains personal medication details and history. Keep it private.</p>
      <button className="secondary" onClick={() => download(profile)}>Download text summary</button>
    </details>
    <h2>Label library</h2>
    <button className="secondary" onClick={explore}><BookOpen />Explore</button>
    <p className="hint">Search Philippine medicine labels by brand or active ingredient.</p>
    <button className="secondary" onClick={evidence}><ChartNoAxesColumn />Evidence</button>
    <p className="hint">See how label details compare with published Philippine medicine labels.</p>
  </div>
}

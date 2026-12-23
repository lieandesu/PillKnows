// Entry point for the standalone test page only. Its cabinet uses tab storage.
import { createRoot } from 'react-dom/client'
import { Bell, BellOff, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import './src/index.css'
import App from './src/App'
import { exampleItems } from './src/comparison'
import { initialCare, loadCare, writeCare } from './src/cabinet'
import { localDate, minute, type Entry } from './src/care'

function setup(now: Date) {
  const data = initialCare()
  data.revision = loadCare().revision
  const profile = data.profiles[0]
  profile.name = 'Alarm test'
  const after = (n: number) => new Date(now.getTime() + n * 60000)
  function schedule(name: string, times: Date[], repeat: 'Once' | 'Daily' | 'Selected days'): Entry {
    const first = times[0]
    const selected = repeat === 'Selected days'
    const days = selected ? [first.getDay(), (first.getDay() + 2) % 7] : [0, 1, 2, 3, 4, 5, 6]
    return {
      ...exampleItems.find(item => item.product_name === name)!,
      saved_at: now.toISOString(),
      plan: {
        start: localDate(first),
        end: localDate(first, selected ? 2 : repeat === 'Daily' ? 1 : 0),
        days, times: times.map(minute).sort(), remind: true,
        instructions: repeat + ' · Test only. Do not take medicine for this reminder.',
      },
    }
  }
  const daily = [after(4), after(6)]
  // Avoid placing a morning slot before the start of a late-night test.
  if (localDate(daily[0]) !== localDate(daily[1])) daily.shift()
  profile.items = [
    schedule('Biogesic', [after(2)], 'Once'),
    schedule('Tempra Forte', daily, 'Daily'),
    schedule('Bioflu', [after(8)], 'Selected days'),
  ]
  writeCare(data)
}

// The sound follows the actual PillKnows banner, with no separate alarm timer.
function chime(context: AudioContext) {
  for (const [delay, frequency] of [[0, 660], [0.22, 880]]) {
    const start = context.currentTime + delay
    const note = context.createOscillator()
    const gain = context.createGain()
    note.frequency.value = frequency
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(0.07, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.65)
    note.connect(gain).connect(context.destination)
    note.start(start)
    note.stop(start + 0.7)
  }
}

export function Demo() {
  const [run, setRun] = useState(0)
  const [sound, setSound] = useState<AudioContext>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!sound) return
    const observer = new MutationObserver(records => {
      if (records.some(record => Array.from(record.addedNodes).some(node =>
        node instanceof Element && node.matches('aside.reminder')))) chime(sound)
    })
    observer.observe(document.getElementById('root')!, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [sound])
  async function toggle() {
    if (sound) {
      await sound.close()
      setSound(undefined)
      return
    }
    try {
      const context = new AudioContext()
      await context.resume()
      chime(context)
      setSound(context)
    } catch { setFailed(true) }
  }
  return <>
    <div className="demoBar">
      <div><b>Reminder practice</b><br />Examples only. Keep this tab open.</div>
      <button onClick={toggle} aria-pressed={!!sound} disabled={failed}>
        {sound ? <Bell /> : <BellOff />}
        {failed ? 'Sound unavailable' : sound ? 'Chime on' : 'Enable test chime'}
      </button>
      <button onClick={() => {
        if (!confirm('Replace this tab’s practice records with fresh test times?')) return
        setup(new Date())
        setRun(run + 1)
      }}><RotateCcw />Restart test</button>
    </div>
    <App key={run} />
  </>
}

if (!loadCare().revision) setup(new Date())
createRoot(document.getElementById('root')!).render(<Demo />)

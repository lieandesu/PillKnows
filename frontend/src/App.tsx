import './motion.css'
import './review.css'
import { Evidence } from './Evidence'
import { ExampleMap } from './Map'
import { samplePair } from './comparison'
import { Comparison, type LabelPair } from './CompareScreen'
import { Package } from './Artwork'
import { publicDemo } from './api'
import { useEffect, useRef, useState } from 'react'
import './care.css'
import { ChartNoAxesColumn, ArrowLeft, ScanLine, Users, House, PanelsTopLeft } from 'lucide-react'
import { initialCare, loadCare, writeCare } from './cabinet'
import { createDemo, loadDemo, storeDemo } from './demo'
import { record, uid, type Care, type Entry, type Profile, type Slot, type Status } from './care'
import { PlanEditor, StockEditor, ManageMedicine } from './Plan'
import { Today } from './Today'
import { Insights } from './Insights'
import { DemoProfile, Profiles, Preferences } from './Profiles'
import { Reminders } from './Reminders'
import { syncWindows, windowsAlarms } from './windowsAlarms'
import { CabinetScreen } from './CabinetScreen'
import { ConfirmScreen } from './ConfirmScreen'
import { Explanation, Explore, IngredientPage } from './Learn'
import { ScanScreen } from './ScanScreen'
import { exampleLabel } from './knowledge'
import { MedicineRow, Notice, Title } from './ui'
import type { CabinetItem, Checks, Medicine } from './types'

const nav = { Today: House, Cabinet: PanelsTopLeft, Scan: ScanLine, Insights: ChartNoAxesColumn, Profiles: Users }
type Tab = keyof typeof nav
type Origin = NonNullable<CabinetItem['origin']>
type Page =
  | { page: 'map' | 'explore' | 'settings' | 'evidence' | 'choose' }
  | { page: 'plan' | 'stock'; item: Entry }
  | { page: 'compare'; samples: boolean; pair?: LabelPair }
  | { page: 'confirm'; label: Medicine; origin: Origin; lines?: string[]; editing?: Entry; line?: number }
  | { page: 'explain'; item: Entry }
  | { page: 'ingredient'; name: string }
function read() {
  try {
    return loadCare()
  } catch {
    return null
  }
}

export default function App() {
  const [change,setChange] = useState<{item: CabinetItem; remove:boolean}>()
  useEffect(()=>{
    if(!change) return
    const timer=window.setTimeout(()=>setChange(undefined),2500)
    return ()=>clearTimeout(timer)
  },[change])
  const [tab, setTab] = useState<Tab>('Today')
  const [pages, setPages] = useState<Page[]>([])
  const [stored, setStored] = useState(read)
  const [demo, setDemo] = useState(loadDemo)
  const [alarmIssue, setAlarmIssue] = useState('')
  const [syncing, setSyncing] = useState(false)
  const latest = useRef(0)
  function sendAlarms(saved: Care) {
    if (!windowsAlarms) return
    const request = ++latest.current
    setSyncing(true)
    syncWindows(saved).catch(() =>
      'Windows alarms could not update. Earlier alarms may still sound. Start PillKnows for Windows and retry.'
    ).then(message => {
      if (request !== latest.current) return
      setAlarmIssue(message)
      setSyncing(false)
    })
  }
  useEffect(() => {
    if (!windowsAlarms) return
    const refresh = () => {
      const current = read()
      if (current) sendAlarms(current)
    }
    refresh()
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [])
  const data = stored ?? initialCare()
  const profile = demo ?? data.profiles.find(p => p.id === data.active)!
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const refresh = () => setNow(new Date())
    const timer = setInterval(refresh, 10000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  const [recent, setRecent] = useState<CabinetItem[]>([])
  const [photo, setPhoto] = useState<string>()
  const [problem, setProblem] = useState('')
  const large = data.large
  const [retake, setRetake] = useState(false)
  const [homeKey, setHomeKey] = useState(0)
  const main = useRef<HTMLElement>(null)
  const page = pages.at(-1)
  const items = profile.items
  const labels = [...recent, ...items].filter(item => !item.sample)
  const compareLabels = labels.length >= 2 ? () => push({ page: 'compare', samples: false }) : undefined
  function persist(next: Care) {
    if (!stored) return false
    try {
      const saved = writeCare(next)
      setStored(saved)
      sendAlarms(saved)
      setProblem('')
      return true
    } catch (error) {
      setProblem(error instanceof Error && error.message.startsWith('Another tab') ? error.message :
        'Changes could not be saved. Check this browser’s storage access and available space.')
      return false
    }
  }
  function saveProfile(next: Profile) {
    if (demo) {
      storeDemo(next)
      setDemo(next)
      return true
    }
    return persist({ ...data, profiles: data.profiles.map(p => p.id === next.id ? next : p) })
  }
  function changeDemo(next: Profile | null) {
    storeDemo(next)
    setDemo(next)
    setRecent([])
    setChange(undefined)
    go('Today')
  }
  function startDemo() { changeDemo(createDemo(new Date())) }
  function switchProfile(next: Care) {
    if (!persist(next)) return false
    if (demo) {
      changeDemo(null)
      return true
    }
    if (next.active !== profile.id) {
      setRecent([])
      setChange(undefined)
      go('Today')
    }
    return true
  }
  function log(slot: Slot, status: Status | null) {
    saveProfile(record(profile, slot, status, new Date()))
  }
  function push(next: Page) { setPages([...pages, next]) }
  function replaceItem(item: Entry) {
    if (!saveProfile({ ...profile, items: items.map(m => m.id === item.id ? item : m) })) return
    setRecent(prev => prev.filter(m => m.id !== item.id))
    setPages([{ page: 'explain', item }])
  }
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo)
    },
    [photo],
  )
  useEffect(() => {
    main.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [tab, pages, homeKey, problem])
  function go(dest: Tab) {
    setNow(new Date())
    setRetake(false)
    setTab(dest)
    setPages([])
    setProblem('')
    setPhoto(undefined)
    setHomeKey((k) => k + 1)
  }
  function back() {
    if (pages.length <= 1) go(tab)
    else {
      setPages(pages.slice(0, -1))
      setProblem('')
    }
  }
  function open(item: CabinetItem) {
    setPages([...pages, { page: 'explain', item }])
  }
  function learn(name: string) {
    setPages([...pages, { page: 'ingredient', name }])
  }
  function start(label: Medicine, origin: Origin, file?: File, lines?: string[]) {
    setPhoto(file ? URL.createObjectURL(file) : undefined)
    setPages([{ page: 'confirm', label, origin, lines }])
  }
  function confirm(label: Medicine, checks: Checks | null) {
    if (page?.page !== 'confirm') return
    const item: Entry = {
      ...page.editing,
      ...label,
      id: page.editing?.id ?? uid(),
      origin: page.origin,
      sample: false,
      flags: checks?.flags ?? [],
      resolutions: checks?.ingredients,
      checked: !!checks,
      saved_at: new Date().toISOString(),
    }
    if (page.editing && pages.at(-2)?.page === 'compare') {
      if (items.some(m => m.id === item.id)) {
        if (!saveProfile({ ...profile, items: items.map(m => m.id === item.id ? item : m) })) return
      } else {
        setRecent(prev => prev.map(m => m.id === item.id ? item : m))
      }
      return back()
    }
    if (page.editing) return replaceItem(item)
    if (page.origin === 'photo') setRecent((prev) => [item, ...prev.slice(0, 4)])
    setPages([{ page: 'explain', item }])
  }
  function update(item: Entry, remove = false) {
    const next = remove ? items.filter(i => i.id !== item.id)
      : [{ ...item, saved_at: new Date().toISOString() }, ...items]
    if (!saveProfile({ ...profile, items: next })) return
    setRecent(prev => prev.filter(i => i.id !== item.id))
    setChange({ item, remove })
    go('Cabinet')
  }
  function showMap() {
    setPages([...pages, { page: 'map' }])
  }
  function scanner(quick = false) {
    return <ScanScreen
      quick={quick}
      onMap={showMap}
      onSamples={() => push({ page: 'compare', samples: true })}
      onCompare={compareLabels}
      retake={retake}
      key={homeKey}
      onOpen={open}
      recent={[...recent, ...items.filter(i => i.origin === 'photo')]}
      onScanned={({ review_lines, ...label }, file) => start(label, 'photo', file, review_lines ?? undefined)}
      onManual={() => start({ product_name: null, dosage_form: null, ingredients: [] }, 'manual')}
      onExample={name => {
        const label = exampleLabel(name === 'unclear' ? 'Biogesic' : name)
        if (name === 'unclear') label.ingredients[0].strength_value = null
        start(label, 'example')
      }}
    />
  }
  function content() {
    if (page?.page === 'compare') return <Comparison
      choices={page.samples ? samplePair : labels}
      samples={page.samples}
      recent={recent}
      pair={page.pair}
      select={pair => setPages([...pages.slice(0, -1), { ...page, pair }])}
      edit={(item, line) => push({ page: 'confirm', label: item, origin: item.origin ?? 'manual', editing: item, line })}
    />
    if (page?.page === 'explore') return <Explore items={items} open={open} learn={learn} />
    if (page?.page === 'evidence') return <Evidence showMap={showMap} />
    if (page?.page === 'plan' || page?.page === 'stock') {
      const Editor = page.page === 'plan' ? PlanEditor : StockEditor
      return <Editor item={page.item} profile={profile} cancel={back} save={replaceItem} />
    }
    if (page?.page === 'choose') return <div className="stack">
      <Title>Choose a medicine</Title>
      {items.map(item => <MedicineRow key={item.id} item={item} open={() => push({ page: 'plan', item })} />)}
      <button className="secondary" onClick={() => go('Scan')}>Add a medicine</button>
    </div>
    if (page?.page === 'map') return <ExampleMap learn={learn} open={open} />
    if (page?.page === 'confirm')
      return (
        <ConfirmScreen
          editing={!!page.editing}
          line={page.line}
          source={page.origin}
          initial={page.label}
          lines={page.lines}
          photoUrl={photo}
          onRetake={() => { go('Scan'); setRetake(true) }}
          onConfirm={confirm}
          onCancel={back}
        />
      )
    if (page?.page === 'ingredient') return <IngredientPage name={page.name} items={items} open={open} />
    if (page?.page === 'explain') {
      const saved = items.find(m => m.id === page.item.id)
      const item = saved ?? page.item
      return (
        <Explanation
          m={item}
          saved={!!saved}
          manage={saved && <ManageMedicine item={item} profile={profile}
            schedule={() => push({ page: 'plan', item })}
            stock={() => push({ page: 'stock', item })}
            edit={() => push({ page: 'confirm', label: item, origin: item.origin ?? 'manual', editing: item })} />}
          photo={pages.length === 1 ? photo : undefined}
          learn={learn}
          save={() => update(item)}
          remove={() => update(item, true)}
          showCabinet={() => go('Cabinet')}
          edit={() => {
            setRecent((prev) => prev.filter((i) => i.id !== item.id))
            setPages([{ page: 'confirm', label: item, origin: item.origin ?? 'manual' }])
          }}
        />
      )
    }
    if (page?.page === 'settings') {
      return (
          <div className="stack">
            <Title>Settings</Title>
            <Preferences data={data} save={persist} />
            <section className="stack">
              <h2>Your privacy</h2>
              <p>
                No account is needed. Your cabinet is stored in this browser. Anyone with access to this
                browser profile may see it.
              </p>
              {publicDemo ? (
                <p>
                  Photos and label details stay on this device. Your browser reads the photo and
                  compares the text with a limited built-in catalog. Only confirmed entries you
                  add to your cabinet are saved. The photo and full transcript are temporary.
                </p>
              ) : <>
              <p>
                Windows OCR reads photos on the server. If Gemini is selected, photos go to Google. PillKnows saves label text when you add a
                medicine, not the photo. Recent unsaved scans disappear on refresh.
              </p>
              <p>
                Ingredient names may go to the U.S. National Library of Medicine’s RxNorm service for
                matching.
              </p>
              </>}
              <button className="secondary" onClick={() => go('Cabinet')}>
                Manage my cabinet
              </button>
            </section>
            <h2>About the information</h2>
            <p>
              Guides summarize published sources and don’t assess suitability, interactions or doses. Ask
              a pharmacist or doctor about personal concerns.
            </p>
            <p className="fine">
              This product uses publicly available data from the U.S. National Library of Medicine (NLM),
              National Institutes of Health, Department of Health and Human Services. NLM is not
              responsible for the product and does not endorse or recommend it.
            </p>
          </div>
        )
    }
    switch (tab) {
      case 'Today':
        return <Today key={homeKey} profile={profile} now={now} open={open} log={log} quick={scanner(true)}
          startDemo={startDemo} cabinet={() => go('Cabinet')} compare={compareLabels}
          scan={() => go('Scan')} profiles={() => go('Profiles')} schedule={() => push({ page: 'choose' })} />
      case 'Scan': return scanner()
      case 'Cabinet':
        return <CabinetScreen compare={compareLabels} showMap={showMap} profile={profile} add={() => go('Scan')} open={open} learn={learn} />
      case 'Insights':
        return <Insights profile={profile} now={now} open={open} learn={learn} log={log}
          explore={() => push({ page: 'explore' })} evidence={() => push({ page: 'evidence' })} map={showMap} />
      case 'Profiles':
        return demo ? <DemoProfile reset={startDemo} /> :
          <Profiles data={data} save={switchProfile} startDemo={startDemo} settings={() => push({ page: 'settings' })} />
    }
  }
  return (
    <div className={'app' + (large ? ' large' : '')}>
      <div className="air" aria-hidden="true">
        {[0,1].map(i=><svg key={i} viewBox="0 0 144 540" fill="none" stroke="#408e72" strokeWidth="2">
          <path d="M0 55C210 96 -80 260 95 360Q185 420 0 490" strokeDasharray="3 8" strokeLinecap="round"/>
          <g><path fill="#cbe7db" d="M52 89a13 13 0 0 1 20 17l-23 27a13 13 0 0 1-20-17Z"/><path d="M41 102l20 17"/></g>
          <g><circle cx="67" cy="370" r="18" fill="#ffdf9b"/><path d="M52 380l30-20"/></g>
          <path fill="#efae3c" stroke="none" d="M96 220q1 14 12 15-11 1-12 15-2-14-12-15 11-1 12-15"/>
        </svg>)}
      </div>
      {change && tab==='Cabinet' && !page && <div role="status" className={'receipt '+(change.remove?'removed':'added')}>
        <Package medicine={change.item}/>{change.remove?'Removed from cabinet':'Added to cabinet'}
      </div>}
      <Reminders data={data} now={now} view={p => {
        if (demo && p.id === data.active) changeDemo(null)
        else if (p.id === profile.id) go('Today')
        else switchProfile({ ...data, active: p.id })
      }} />
      <header>
        <div className="bar">
          {page && (
            <button className="icon" aria-label="Back" onClick={back}>
              <ArrowLeft />
            </button>
          )}
          <button className="brand" onClick={() => go('Today')}>
            <img src="/favicon.svg" alt="" />
            PillKnows
          </button>
          <nav aria-label="Main">
            {(Object.keys(nav) as Tab[]).map((t) => {
              const Icon = nav[t]
              return (
                <button key={t} className={t === 'Scan' ? 'scanNav' : ''} aria-current={t === tab ? 'page' : undefined} onClick={() => go(t)}>
                  <Icon />
                  {t}
                </button>
              )
            })}
          </nav>
        </div>
      </header>
      <main key={page?.page ?? tab} className={!page && (tab === 'Scan' || tab === 'Today') ? 'home' : ''} ref={main} tabIndex={-1}>
        {demo ? <div className="demoBar">
          <button className="link" onClick={() => go('Profiles')}><Users size={19} />Demo profile</button>
          <button className="link" onClick={() => changeDemo(null)}>Exit demo</button>
        </div> : (page || tab !== 'Today') && tab !== 'Profiles' && <button className="activeCare" onClick={() => go('Profiles')}>
          <Users size={19} />Care for {profile.name}
        </button>}
        {(problem || (!demo && stored === null)) && (
          <Notice title="Cabinet storage unavailable">
            {problem || 'This browser’s saved data is blocked or damaged. You can still explore labels.'}
          </Notice>
        )}
        {windowsAlarms && !demo && (alarmIssue ? <Notice title="Check Windows alarms">
          <p>{alarmIssue}</p>
          <button className="link" onClick={() => window.location.reload()}>Reload and retry</button>
        </Notice> : <p className="fine" role="status">{syncing ? 'Updating Windows alarms…' :
          'Windows edition · Keep the PillKnows tray app running for alarms.'}</p>)}
        {content()}
        <footer>PillKnows does not give medical advice.</footer>
      </main>
    </div>
  )
}

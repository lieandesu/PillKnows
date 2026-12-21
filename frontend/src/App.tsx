import './motion.css'
import './review.css'
import { Evidence } from './Evidence'
import { ExampleMap } from './Map'
import { Package } from './Artwork'
import { publicDemo } from './api'
import { useEffect, useRef, useState } from 'react'
import { ChartNoAxesColumn, ArrowLeft, BookOpen, CircleUserRound, House, PanelsTopLeft } from 'lucide-react'
import { addToCabinet, loadCabinet, removeFromCabinet } from './cabinet'
import { CabinetScreen } from './CabinetScreen'
import { ConfirmScreen } from './ConfirmScreen'
import { Explanation, Explore, IngredientPage } from './Learn'
import { ScanScreen } from './ScanScreen'
import { exampleLabel } from './knowledge'
import { Notice, Title } from './ui'
import type { CabinetItem, Checks, Medicine } from './types'

const nav = { Home: House, 'My Cabinet': PanelsTopLeft, Explore: BookOpen, Evidence: ChartNoAxesColumn, Profile: CircleUserRound }
type Tab = keyof typeof nav
type Origin = NonNullable<CabinetItem['origin']>
type Page =
  | { page: 'map' }
  | { page: 'confirm'; label: Medicine; origin: Origin; lines?: string[] }
  | { page: 'explain'; item: CabinetItem }
  | { page: 'ingredient'; name: string }
function read() {
  try {
    return loadCabinet()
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
  const [tab, setTab] = useState<Tab>('Home')
  const [pages, setPages] = useState<Page[]>([])
  const [cabinet, setCabinet] = useState(read)
  const [recent, setRecent] = useState<CabinetItem[]>([])
  const [photo, setPhoto] = useState<string>()
  const [problem, setProblem] = useState('')
  const [large, setLarge] = useState(false)
  const [retake, setRetake] = useState(false)
  const [homeKey, setHomeKey] = useState(0)
  const main = useRef<HTMLElement>(null)
  const page = pages.at(-1)
  const items = cabinet ?? []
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
    const item: CabinetItem = {
      ...label,
      id: Date.now() + '-' + Math.random().toString(36).slice(2),
      origin: page.origin,
      sample: false,
      flags: checks?.flags ?? [],
      resolutions: checks?.ingredients,
      checked: !!checks,
      saved_at: new Date().toISOString(),
    }
    if (page.origin === 'photo') setRecent((prev) => [item, ...prev.slice(0, 4)])
    setPages([{ page: 'explain', item }])
  }
  function update(item: CabinetItem, remove = false) {
    try {
      if (remove) {
        removeFromCabinet(item.id)
        setRecent((prev) => prev.filter((i) => i.id !== item.id))
      } else addToCabinet({ ...item, saved_at: new Date().toISOString() })
      setCabinet(loadCabinet())
      setChange({item,remove})
      go('My Cabinet')
    } catch {
      setProblem('This browser could not update the cabinet. Check storage access and available space.')
    }
  }
  function showMap() {
    setPages([...pages, { page: 'map' }])
  }
  function content() {
    if (page?.page === 'map') return <ExampleMap learn={learn} open={open} />
    if (page?.page === 'confirm')
      return (
        <ConfirmScreen
          source={page.origin}
          initial={page.label}
          lines={page.lines}
          photoUrl={photo}
          onRetake={() => { go('Home'); setRetake(true) }}
          onConfirm={confirm}
          onCancel={back}
        />
      )
    if (page?.page === 'ingredient') return <IngredientPage name={page.name} items={items} open={open} />
    if (page?.page === 'explain') {
      const item = page.item
      return (
        <Explanation
          m={item}
          saved={items.some((m) => m.id === item.id)}
          photo={pages.length === 1 ? photo : undefined}
          learn={learn}
          save={() => update(item)}
          remove={() => update(item, true)}
          showCabinet={() => go('My Cabinet')}
          edit={() => {
            setRecent((prev) => prev.filter((i) => i.id !== item.id))
            setPages([{ page: 'confirm', label: item, origin: item.origin ?? 'manual' }])
          }}
        />
      )
    }
    switch (tab) {
      case 'Home':
        return (
          <ScanScreen
            onMap={showMap}
            retake={retake}
            key={homeKey}
            onOpen={open}
            recent={[
              ...recent,
              ...items.filter((i) => i.origin === 'photo' && !recent.some((r) => r.id === i.id)),
            ]}
            onScanned={({ review_lines, ...label }, file) => start(label, 'photo', file, review_lines ?? undefined)}
            onManual={() => start({ product_name: null, dosage_form: null, ingredients: [] }, 'manual')}
            onExample={name => {
              const label = exampleLabel(name === 'unclear' ? 'Biogesic' : name)
              if (name === 'unclear') label.ingredients[0].strength_value = null
              start(label, 'example')
            }}
          />
        )
      case 'My Cabinet':
        return <CabinetScreen showMap={showMap} items={items} add={() => go('Home')} open={open} learn={learn} />
      case 'Explore':
        return <Explore items={items} open={open} learn={learn} />
      case 'Evidence':
        return <Evidence showMap={showMap} />
      case 'Profile':
        return (
          <div className="stack">
            <Title>Profile</Title>
            <div className="panel stack">
              <h2>Reading preferences</h2>
              <label className="between">
                Larger text
                <input type="checkbox" checked={large} onChange={(e) => setLarge(e.target.checked)} />
              </label>
              <small>Applies during this visit.</small>
            </div>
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
              <button className="secondary" onClick={() => go('My Cabinet')}>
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
      {change && tab==='My Cabinet' && !page && <div role="status" className={'receipt '+(change.remove?'removed':'added')}>
        <Package medicine={change.item}/>{change.remove?'Removed from cabinet':'Added to cabinet'}
      </div>}
      <header>
        <div className="bar">
          {page && (
            <button className="icon" aria-label="Back" onClick={back}>
              <ArrowLeft />
            </button>
          )}
          <button className="brand" onClick={() => go('Home')}>
            <img src="/favicon.svg" alt="" />
            PillKnows
          </button>
          <nav aria-label="Main">
            {(Object.keys(nav) as Tab[]).map((t) => {
              const Icon = nav[t]
              return (
                <button key={t} aria-current={t === tab ? 'page' : undefined} onClick={() => go(t)}>
                  <Icon />
                  {t}
                </button>
              )
            })}
          </nav>
        </div>
      </header>
      <main key={page?.page ?? tab} className={!page && tab === 'Home' ? 'home' : ''} ref={main} tabIndex={-1}>
        {(problem || cabinet === null) && (
          <Notice title="Cabinet storage unavailable">
            {problem || 'This browser’s saved data is blocked or damaged. You can still explore labels.'}
          </Notice>
        )}
        {content()}
        <footer>PillKnows does not give medical advice.</footer>
      </main>
    </div>
  )
}

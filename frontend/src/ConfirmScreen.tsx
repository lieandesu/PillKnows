import { Camera, CheckCircle2, PencilLine, Plus, Trash2, TriangleAlert } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { checkMedicine } from './api'
import { compare, labelSource } from './catalog'
import { pendingLines, pendingMessage } from './comparison'
import type { CabinetItem, Checks, Medicine } from './types'
import { Notice, Source, Title } from './ui'

interface Props {
  line?: number
  editing?: boolean
  initial: Medicine
  source: NonNullable<CabinetItem['origin']>
  photoUrl?: string
  lines?: string[]
  onConfirm: (medicine: Medicine, result: Checks | null) => void
  onCancel: () => void
  onRetake: () => void
}
const blank = { name: '', strength: '', unit: '', raw_text: null as string | null }
const valid = (text: string) => /^\d+(\.\d+)?$/.test(text.trim()) && Number.isFinite(Number(text))
export function ConfirmScreen({ editing, initial, source, photoUrl, lines, line, onConfirm, onCancel, onRetake }: Props) {
  const [name, setName] = useState(initial.product_name ?? '')
  const [form, setForm] = useState(initial.dosage_form ?? '')
  const [rows, setRows] = useState(() =>
    initial.ingredients.length
      ? initial.ingredients.map((i) => ({
          name: i.name ?? '',
          strength: i.strength_value?.toString() ?? '',
          unit: i.unit ?? '',
          raw_text: i.raw_text,
        }))
      : [blank],
  )
  const [result, setResult] = useState<{ label: Medicine; checks: Checks | null }>()
  const [manual, setManual] = useState(false)
  const [problem, setProblem] = useState('')
  const label = useMemo<Medicine>(
    () => ({
      product_name: name.trim() || null,
      dosage_form: form.trim() || null,
      ingredients: rows.map((r) => ({
        name: r.name.trim() || null,
        strength_value: valid(r.strength) ? Number(r.strength) : null,
        unit: r.unit.trim() || null,
        raw_text: r.raw_text,
      })),
    }),
    [name, form, rows],
  )
  const empty = !label.product_name && !label.ingredients.some((i) => i.name)
  const checks = result?.label === label ? result.checks : undefined
  const review = checks ?? compare(label)
  const showReview = !empty || source === 'photo' || !!name || !!form || rows.some(r => r.strength || r.unit)
  const issues = showReview ? review.flags : []
  const pending = pendingLines(issues)
  useEffect(() => {
    if (line === undefined) return
    const frame = requestAnimationFrame(() => {
      const row = document.getElementById('ingredient-' + line)
      const input = row?.querySelector<HTMLInputElement>('input.uncertain') ?? row?.querySelector('input')
      input?.focus({ preventScroll: true })
      input?.scrollIntoView({ block: 'center' })
    })
    return () => cancelAnimationFrame(frame)
  }, [line])
  const busy = !empty && checks === undefined
  useEffect(() => {
    if (empty) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      checkMedicine(label, controller.signal)
        .then((data) => {
          if (!controller.signal.aborted) setResult({ label, checks: data })
        })
        .catch(() => {
          if (!controller.signal.aborted) setResult({ label, checks: null })
        })
    }, 500)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [empty, label])
  function mark(field: string) {
    return issues.some(f => f.field === field)
      ? { 'aria-describedby': 'review-' + field, className: 'uncertain' } : {}
  }
  function notes(field: string) {
    const flags = issues.filter(f => f.field === field)
    if (!flags.length) return null
    return <div className="fieldHint" data-field={field} id={'review-' + field}>
      <TriangleAlert size={19} aria-hidden="true" />
      <div>{flags.map(f => <div key={f.code}>
        <b>{f.code === 'FIELD_UNREADABLE' ? (field.endsWith('.unit') ? 'Missing unit' : 'Missing detail') :
          f.code === 'STRENGTH_MISSING' ? 'Missing strength' :
          f.code === 'SEED_MISMATCH' ? 'Different from the reference label' : 'Check this field'}</b>
        {' '}{f.reason}
      </div>)}</div>
    </div>
  }
  function enterManually() {
    setManual(true)
    setName('')
    setForm('')
    setRows([blank])
    setProblem('')
    document.getElementById('package-name')?.focus()
  }
  function change(index: number, patch: Partial<typeof blank>) {
    setRows(rows.map((r, i) => (i === index ? { ...r, ...patch } : r)))
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    if (empty) return setProblem('Enter the product name or an ingredient.')
    if (rows.some((r) => r.strength.trim() && !valid(r.strength)))
      return setProblem('Use a number like 2.5 for strength or leave it blank.')
    onConfirm(label, checks ?? null)
  }
  const ref = labelSource(label)
  return (
    <form data-checking={busy} className="stack" onSubmit={submit}>
      <Title>Check the label</Title>
      {source === 'example' ? (
        <div className="tinted">
          Example label · No photo was read.
          {!initial.ingredients[0]?.strength_value && <p>The number was left blank to practice reviewing an unclear label.</p>}
          {ref && <Source url={ref.url}>
            {ref.name} · {ref.publisher}
          </Source>}
        </div>
      ) : (
        <p>
          {source === 'photo'
            ? 'Photo readers can misread small print. Correct each line or try a clearer photo.'
            : 'Copy the details as printed on your medicine.'}{' '}
          Leave anything unclear blank.
        </p>
      )}
      {showReview && <div className={ref && !issues.length ? 'matchBanner exact' : 'matchBanner'} role="status">
        {ref && !issues.length ? <CheckCircle2 /> : <TriangleAlert />}
        <div><b>{ref ? 'Exact catalog match' : 'Not an exact product match'}</b>
          <p>{issues.length
            ? 'Check the amber fields against the package. Leave unreadable details blank.'
            : 'All label fields match a listed formulation. Check the photo or package before confirming.'}</p>
        </div>
      </div>}
      {pending.size > 0 && <Notice title={pendingMessage(pending.size)}>
        Check the highlighted fields against the label. Leave anything unreadable blank.
      </Notice>}
      {source === 'photo' && !editing && <div className="alternatives">
        <button type="button" className="secondary" onClick={onRetake}><Camera />Retake photo</button>
        {!manual && <button type="button" className="link" onClick={enterManually}><PencilLine />Enter manually</button>}
      </div>}
      {photoUrl && <img src={photoUrl} className="photo" alt="Your medicine label" />}
      {!!lines?.length && (
        <details className="transcript">
          <summary>Compare with text read from photo</summary>
          <p className="fine">Check against the photo before copying. This full transcript is temporary.</p>
          <div tabIndex={0} role="region" aria-label="Photo transcript">{lines.join('\n')}</div>
        </details>
      )}
      <label>
        Name on the package
        <input id="package-name" {...mark('product_name')} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
      </label>
      {notes('product_name')}
      {checks?.label_source && source !== 'example' && (
        <Source url={checks.label_source}>Compare with the published formulation</Source>
      )}
      <label>
        Form
        <input
          {...mark('dosage_form')}
          placeholder="Tablet, capsule, syrup…"
          value={form}
          onChange={(e) => setForm(e.target.value)}
        />
      </label>
      {notes('dosage_form')}
      {rows.map((r, i) => (
        <fieldset key={i} id={'ingredient-' + i} className="panel stack">
          <div className="between">
            <h2>Ingredient {i + 1}</h2>
            {rows.length > 1 && (
              <button
                className="icon"
                type="button"
                aria-label={'Remove ingredient ' + (i + 1)}
                onClick={() => setRows(rows.filter((_, j) => j !== i))}
              >
                <Trash2 size={20} />
              </button>
            )}
          </div>
          {r.raw_text && <p className="fine">Text read from photo · “{r.raw_text}”</p>}
          <label>
            Active ingredient
            <input {...mark('ingredients.' + i + '.name')} value={r.name} onChange={(e) => change(i, { name: e.target.value })} />
          </label>
          {notes('ingredients.' + i + '.name')}
          <div className="pair fields">
            <label>
              Strength
              <input
                {...mark('ingredients.' + i + '.strength')}
                inputMode="decimal"
                value={r.strength}
                aria-invalid={!!r.strength && !valid(r.strength)}
                onChange={(e) => change(i, { strength: e.target.value })}
              />
            </label>
            <label>
              Unit
              <input
                {...mark('ingredients.' + i + '.unit')}
                placeholder="mg, mg/5 mL…"
                value={r.unit}
                onChange={(e) => change(i, { unit: e.target.value })}
              />
            </label>
          </div>
          {notes('ingredients.' + i + '.strength')}
          {notes('ingredients.' + i + '.unit')}
        </fieldset>
      ))}
      {notes('ingredients')}
      <button className="link" type="button" onClick={() => setRows([...rows, blank])}>
        <Plus />
        Add another ingredient
      </button>
      <div aria-live="polite">
        {busy ? (
          'Checking the label…'
        ) : checks === null ? (
          <Notice title="Automatic checks unavailable">
            Compare every detail yourself. Unmatched names won’t be linked.
          </Notice>
        ) : issues.length ? (
          'Review the highlighted details before continuing.'
        ) : (
          'Confirm only what you can read on the label.'
        )}
      </div>
      {problem && <p role="alert">{problem}</p>}
      <button type="submit" className="primary" disabled={busy || empty}>
        {editing ? 'Confirm label changes' : 'Confirm & explain'}
      </button>
      <button type="button" className="link" onClick={onCancel}>
        {!editing && source === 'photo' ? 'Try a different photo' : 'Cancel'}
      </button>
    </form>
  )
}

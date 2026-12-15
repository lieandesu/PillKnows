import { Plus } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { checkMedicine } from './api'
import { sampleFlags } from './sample'
import type { Flag, Medicine } from './types'
import { FlagNotes, Notice, Title } from './ui'

interface Props {
  initial: Medicine
  source: 'photo' | 'manual' | 'sample'
  photoUrl: string | null
  onConfirm: (medicine: Medicine, flags: Flag[], checked: boolean) => void
  onCancel: () => void
}

interface FormIngredient {
  name: string
  strength: string
  unit: string
  raw_text: string | null
}

/** The last finished check. flags is null when the check failed. */
type CheckResult = { medicine: Medicine; flags: Flag[] | null }
type CheckStatus = 'idle' | 'checking' | 'done' | 'failed'

const isNumber = (text: string) => /^\d+(\.\d+)?$/.test(text.trim())
const orNull = (text: string) => text.trim() || null

const toForm = (item: Medicine['ingredients'][number]): FormIngredient => ({
  name: item.name ?? '',
  strength: item.strength_value?.toString() ?? '',
  unit: item.unit ?? '',
  raw_text: item.raw_text,
})

const blank: FormIngredient = { name: '', strength: '', unit: '', raw_text: null }

export function ConfirmScreen({ initial, source, photoUrl, onConfirm, onCancel }: Props) {
  const [product, setProduct] = useState(initial.product_name ?? '')
  const [form, setForm] = useState(initial.dosage_form ?? '')
  const [ingredients, setIngredients] = useState<FormIngredient[]>(
    initial.ingredients.length ? initial.ingredients.map(toForm) : [blank],
  )
  const [result, setResult] = useState<CheckResult | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  const medicine = useMemo<Medicine>(
    () => ({
      product_name: orNull(product),
      dosage_form: orNull(form),
      ingredients: ingredients
        .filter((item) => item.name.trim() || item.strength.trim() || item.unit.trim() || item.raw_text)
        .map((item) => ({
          name: orNull(item.name),
          strength_value: isNumber(item.strength) ? Number(item.strength) : null,
          unit: orNull(item.unit),
          raw_text: item.raw_text,
        })),
    }),
    [product, form, ingredients],
  )
  const isEmpty = !medicine.product_name && !medicine.ingredients.some((item) => item.name)

  // Check again shortly after the last edit. The rules live in the backend.
  useEffect(() => {
    if (source === 'sample' || isEmpty) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      checkMedicine(medicine, controller.signal)
        .then((flags) => setResult({ medicine, flags }))
        .catch(() => {
          if (!controller.signal.aborted) setResult({ medicine, flags: null })
        })
    }, 700)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [medicine, isEmpty, source])

  // A result only counts for the exact details it was run on, so old flags never linger.
  let status: CheckStatus = 'checking'
  let flags: Flag[] = []
  if (source === 'sample') {
    status = 'done'
    flags = sampleFlags
  } else if (isEmpty) {
    status = 'idle'
  } else if (result?.medicine === medicine) {
    status = result.flags ? 'done' : 'failed'
    flags = result.flags ?? []
  }

  const flagsFor = (field: string) => flags.filter((flag) => flag.field === field)

  function updateIngredient(index: number, change: Partial<FormIngredient>) {
    setIngredients((items) => items.map((item, i) => (i === index ? { ...item, ...change } : item)))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (isEmpty) return setProblem('Enter a medicine name or an ingredient first.')
    if (ingredients.some((item) => item.strength.trim() && !isNumber(item.strength)))
      return setProblem('One strength is not a number. Fix it or leave it blank.')
    setProblem(null)
    try {
      onConfirm(medicine, flags, status === 'done')
    } catch {
      setProblem('This browser could not save the medicine. Its storage may be full, blocked or damaged.')
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <div className="space-y-2">
        <Title>{source === 'manual' ? 'Copy the details from the box' : 'Does this match the box?'}</Title>
        <p className="text-xl text-soft">
          {source === 'manual'
            ? 'Leave anything you cannot read blank.'
            : 'Compare each line with the box and fix anything that is wrong.'}
        </p>
      </div>

      {source === 'sample' && (
        <Notice title="Sample data">This is not a real medicine. Nothing here was read by AI.</Notice>
      )}

      {photoUrl && (
        <img src={photoUrl} alt="Your photo of the medicine box" className="max-h-80 w-full rounded-lg bg-flap object-contain" />
      )}

      <div className="carton">
        <div className="space-y-6 bg-face p-5">
          <Field label="Name on the box" value={product} onChange={setProduct}>
            <FlagNotes flags={flagsFor('product_name')} />
          </Field>
          <Field label="Form, such as tablet or syrup" value={form} onChange={setForm}>
            <FlagNotes flags={flagsFor('dosage_form')} />
          </Field>

          {ingredients.map((item, index) => (
            <fieldset key={index} className="space-y-4 border-t border-line pt-5">
              <legend className="float-left mb-4 w-full text-xl font-semibold">
                Ingredient {ingredients.length > 1 ? index + 1 : ''}
              </legend>
              {item.raw_text && (
                <p className="clear-both text-soft">
                  Text on the box: <span className="break-words text-ink">“{item.raw_text}”</span>
                </p>
              )}
              <div className="clear-both">
                <Field label="Ingredient name" value={item.name} onChange={(name) => updateIngredient(index, { name })}>
                  <FlagNotes flags={flagsFor(`ingredients.${index}.name`)} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="Strength"
                  value={item.strength}
                  numeric
                  invalid={item.strength.trim() !== '' && !isNumber(item.strength)}
                  onChange={(strength) => updateIngredient(index, { strength })}
                />
                <Field label="Unit" value={item.unit} onChange={(unit) => updateIngredient(index, { unit })} />
              </div>
              <FlagNotes flags={flagsFor(`ingredients.${index}.strength`)} />
            </fieldset>
          ))}

          <button type="button" className="btn-quiet w-full" onClick={() => setIngredients((items) => [...items, blank])}>
            <Plus aria-hidden className="size-6" strokeWidth={2} />
            Add another ingredient
          </button>
        </div>
      </div>

      <div role="status">
        {status === 'checking' && <p className="text-soft">Checking the details…</p>}
        {status === 'done' && flags.length === 0 && (
          <p>No reading problems found. Still compare with the box.</p>
        )}
        {status === 'done' && flags.length > 0 && (
          <p>
            {flags.length === 1 ? '1 thing to check' : `${flags.length} things to check`} above.
            You can still save, and the notes stay with this medicine.
          </p>
        )}
        {status === 'failed' && (
          <Notice title="Our checks did not run">
            The PillTwin server is not responding. You can still save after comparing with the box.
          </Notice>
        )}
      </div>

      <div className="space-y-3">
        <p role="alert" className="font-semibold text-error">
          {problem}
        </p>
        <button type="submit" className="btn-primary w-full" disabled={status === 'checking'}>
          I compared it, save to cabinet
        </button>
        <button type="button" className="min-h-14 w-full cursor-pointer text-xl underline" onClick={onCancel}>
          Cancel without saving
        </button>
      </div>
    </form>
  )
}

interface FieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  numeric?: boolean
  invalid?: boolean
  children?: ReactNode
}

function Field({ label, value, onChange, numeric, invalid, children }: FieldProps) {
  return (
    <div className="space-y-2">
      <label className="block space-y-1">
        <span className="font-semibold">{label}</span>
        <input
          className="field"
          value={value}
          autoComplete="off"
          spellCheck={false}
          inputMode={numeric ? 'decimal' : 'text'}
          aria-invalid={invalid}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      {invalid && <p className="text-error">Use numbers only</p>}
      {children}
    </div>
  )
}

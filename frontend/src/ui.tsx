import { TriangleAlert } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import type { Flag, FlagCode } from './types'

const flagTitles: Record<FlagCode, string> = {
  NAME_UNRESOLVED: 'Check this name',
  STRENGTH_MISSING: 'Strength is missing',
  STRENGTH_ODD: 'Check this strength',
  FIELD_UNREADABLE: 'Could not read this',
  SEED_MISMATCH: 'Does not match our list',
}

/** Takes focus when a screen opens, so screen readers announce the change. */
export function Title({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    ref.current?.focus({ preventScroll: true })
  }, [])
  return (
    <h1 ref={ref} tabIndex={-1} className="text-3xl leading-tight font-semibold text-balance">
      {children}
    </h1>
  )
}

export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-lg border border-amber-line bg-amber-bg p-4 text-amber-ink">
      <TriangleAlert aria-hidden className="mt-0.5 size-6 shrink-0" strokeWidth={2} />
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <div>{children}</div>
      </div>
    </div>
  )
}

function fieldName(field: string): string {
  if (field === 'product_name') return 'Name on the box'
  if (field === 'dosage_form') return 'Form'
  const [, index, part] = field.split('.')
  return `Ingredient ${Number(index) + 1} ${part}`
}

/** showField names the field, for places where the note is not right under it. */
export function FlagNotes({ flags, showField = false }: { flags: Flag[]; showField?: boolean }) {
  return flags.map((flag) => (
    <Notice
      key={`${flag.field}-${flag.code}`}
      title={showField ? `${fieldName(flag.field)}: ${flagTitles[flag.code].toLowerCase()}` : flagTitles[flag.code]}
    >
      {flag.reason}
    </Notice>
  ))
}

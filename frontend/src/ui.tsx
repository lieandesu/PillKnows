import { ChevronRight, ExternalLink, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Package } from './Artwork'
import { nameOf, summary } from './knowledge'
import type { CabinetItem, Flag } from './types'

export function Title({ children }: { children: ReactNode }) {
  return <h1>{children}</h1>
}
export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="notice" role="status">
      <TriangleAlert size={21} />
      <div>
        <b>{title}</b>
        <div>{children}</div>
      </div>
    </div>
  )
}
const titles = {
  CATALOG_GAP: 'Check against package',
  NAME_UNRESOLVED: 'Check this name',
  STRENGTH_MISSING: 'Missing strength',
  STRENGTH_ODD: 'Check this strength',
  FIELD_UNREADABLE: 'Missing detail',
  SEED_MISMATCH: 'Different from the reference label',
}
export function FlagNotes({ flags, showField = false }: { flags: Flag[]; showField?: boolean }) {
  return (
    <>
      {flags.map((f) => {
        const [, index, field] = f.field.split('.')
        const prefix = !showField ? '' : index ? 'Ingredient ' + (Number(index) + 1) + ' ' + field + ' · '
          : (f.field === 'product_name' ? 'Product' : f.field === 'dosage_form' ? 'Form' : 'Ingredients') + ' · '
        return (
          <Notice key={f.field + f.code} title={prefix + titles[f.code]}>
            {f.reason}
          </Notice>
        )
      })}
    </>
  )
}
export function MedicineRow({ item, open }: { item: CabinetItem; open: (m: CabinetItem) => void }) {
  return (
    <button className="row" onClick={() => open(item)}>
      <span className="thumb">
        <Package medicine={item} />
      </span>
      <span>
        <b>{nameOf(item)}</b>
        <small>
          {item.sample ? 'Developer sample · ' : item.origin === 'example' ? 'Example · ' : ''}
          {summary(item)}
        </small>
      </span>
      <ChevronRight />
    </button>
  )
}
export function Source({ url, children }: { url: string; children: ReactNode }) {
  return (
    <a className="source" href={url} target="_blank" rel="noreferrer">
      {children}
      <ExternalLink size={17} />
    </a>
  )
}

import { useRef, useState } from 'react'
import type { CabinetItem, Ingredient } from './types'
import { FlagNotes, Notice, Title } from './ui'

interface Props {
  items: CabinetItem[] | null
  onAdd: () => void
  onRemove: (id: string) => void
}

const strength = (item: Ingredient) =>
  item.strength_value === null
    ? 'Strength not recorded'
    : `${item.strength_value} ${item.unit ?? '(unit not recorded)'}`

export function CabinetScreen({ items, onAdd, onRemove }: Props) {
  return (
    <div className="space-y-6">
      <Title>Your cabinet</Title>

      {items === null && (
        <Notice title="Your saved list could not be opened">
          The data in this browser is damaged or blocked. PillTwin has not changed it.
        </Notice>
      )}
      {items?.length === 0 && (
        <p className="text-xl text-soft">Nothing saved yet. Medicines you confirm are kept in this browser.</p>
      )}

      {items && items.length > 0 && (
        <ul className="space-y-6">
          {items.map((item) => (
            <li key={item.id} className="carton">
              <div className="space-y-4 bg-face p-5">
                <div>
                  <h2 className="text-2xl leading-tight font-semibold break-words">
                    {item.product_name ?? 'Name not recorded'}
                  </h2>
                  <p className="text-soft">{item.dosage_form ?? 'Form not recorded'}</p>
                </div>
                {item.sample && <p className="font-semibold">Sample data, not a real medicine</p>}
                <ul className="divide-y divide-line border-y border-line">
                  {item.ingredients.map((ingredient, index) => (
                    <li key={index} className="py-3">
                      <p className="break-words">{ingredient.name ?? 'Ingredient not recorded'}</p>
                      <p className="text-xl font-semibold tabular-nums">{strength(ingredient)}</p>
                    </li>
                  ))}
                </ul>
                <FlagNotes flags={item.flags} showField />
                {!item.checked && (
                  <Notice title="Our checks did not run">These details were saved without being checked.</Notice>
                )}
                <RemoveButton item={item} onRemove={onRemove} />
              </div>
              <p className="bg-carton px-5 py-2 text-white">
                Saved {new Date(item.saved_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
              </p>
            </li>
          ))}
        </ul>
      )}

      <button type="button" className="btn-primary w-full" onClick={onAdd}>
        Add a medicine
      </button>
    </div>
  )
}

function RemoveButton({ item, onRemove }: { item: CabinetItem; onRemove: (id: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [failed, setFailed] = useState(false)
  const name = item.product_name ?? item.ingredients.find((ingredient) => ingredient.name)?.name ?? 'this entry'

  function remove() {
    try {
      onRemove(item.id)
    } catch {
      setFailed(true)
      return
    }
    // This button is about to disappear, so move focus to the page title.
    // The dialog must close first: nothing behind an open one can take focus.
    dialog.current?.close()
    document.querySelector('h1')?.focus()
  }

  return (
    <>
      <button
        type="button"
        className="btn-quiet w-full"
        aria-label={`Remove ${name}`}
        onClick={() => {
          setFailed(false)
          dialog.current?.showModal()
        }}
      >
        Remove
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`remove-${item.id}`}
        className="m-auto w-[calc(100%-2.5rem)] max-w-md rounded-lg bg-face p-5 text-ink backdrop:bg-ink/60"
      >
        <h2 id={`remove-${item.id}`} className="text-2xl leading-tight font-semibold break-words">
          Remove {name} from your list?
        </h2>
        <p className="mt-2">
          This only changes your PillTwin list and cannot be undone. It does not mean you should stop
          taking a medicine.
        </p>
        <p role="alert" className="mt-2 font-semibold text-error">
          {failed && 'This browser could not update your list. Nothing was removed.'}
        </p>
        <div className="mt-4 space-y-3">
          <button type="button" className="btn-quiet w-full" onClick={() => dialog.current?.close()}>
            Keep it
          </button>
          <button type="button" className="btn w-full bg-error text-white hover:bg-ink" onClick={remove}>
            Remove from list
          </button>
        </div>
      </dialog>
    </>
  )
}

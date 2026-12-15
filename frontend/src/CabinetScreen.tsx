import type { CabinetItem, Ingredient } from './types'
import { FlagNotes, Notice, Title } from './ui'

interface Props {
  items: CabinetItem[] | null
  onAdd: () => void
}

const strength = (item: Ingredient) =>
  item.strength_value === null
    ? 'Strength not recorded'
    : `${item.strength_value} ${item.unit ?? '(unit not recorded)'}`

export function CabinetScreen({ items, onAdd }: Props) {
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

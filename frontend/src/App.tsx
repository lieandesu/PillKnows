import { useState } from 'react'
import { addToCabinet, loadCabinet, removeFromCabinet } from './cabinet'
import { CabinetScreen } from './CabinetScreen'
import { ConfirmScreen } from './ConfirmScreen'
import { sampleMedicine } from './sample'
import { ScanScreen } from './ScanScreen'
import type { CabinetItem, Flag, Medicine } from './types'

type Screen =
  | { name: 'scan' | 'cabinet' }
  | { name: 'confirm'; medicine: Medicine; source: 'photo' | 'manual' | 'sample'; photoUrl: string | null }

const emptyMedicine: Medicine = { product_name: null, dosage_form: null, ingredients: [] }

/** null means the saved list exists but could not be opened. */
function readCabinet(): CabinetItem[] | null {
  try {
    return loadCabinet()
  } catch {
    return null
  }
}

export default function App() {
  const [items, setItems] = useState(readCabinet)
  const [screen, setScreen] = useState<Screen>(() =>
    items?.length === 0 ? { name: 'scan' } : { name: 'cabinet' },
  )

  function closeConfirm(next: 'scan' | 'cabinet') {
    if (screen.name === 'confirm' && screen.photoUrl) URL.revokeObjectURL(screen.photoUrl)
    setScreen({ name: next })
  }

  function save(medicine: Medicine, flags: Flag[], checked: boolean, sample: boolean) {
    addToCabinet({
      ...medicine,
      id: `${Date.now()}`, // crypto.randomUUID is unavailable on a phone over plain http
      saved_at: new Date().toISOString(),
      flags,
      checked,
      sample,
    })
    setItems(loadCabinet())
    closeConfirm('cabinet')
  }

  function remove(id: string) {
    removeFromCabinet(id)
    setItems(loadCabinet())
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5">
      <header className="flex flex-wrap items-center justify-between gap-x-4 py-4">
        <p className="text-2xl font-semibold text-carton">PillTwin</p>
        {screen.name !== 'confirm' && (
          <nav className="flex gap-1">
            {(['scan', 'cabinet'] as const).map((name) => (
              <button
                key={name}
                type="button"
                aria-current={screen.name === name ? 'page' : undefined}
                className="min-h-11 cursor-pointer rounded-lg px-4 transition-colors hover:bg-face aria-[current=page]:bg-face aria-[current=page]:font-semibold"
                onClick={() => setScreen({ name })}
              >
                {name === 'scan' ? 'Add' : 'Cabinet'}
              </button>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1 py-4">
        {screen.name === 'scan' && (
          <ScanScreen
            onScanned={(medicine, photo) =>
              setScreen({ name: 'confirm', medicine, source: 'photo', photoUrl: URL.createObjectURL(photo) })
            }
            onManual={() => setScreen({ name: 'confirm', medicine: emptyMedicine, source: 'manual', photoUrl: null })}
            onSample={() => setScreen({ name: 'confirm', medicine: sampleMedicine, source: 'sample', photoUrl: null })}
          />
        )}
        {screen.name === 'confirm' && (
          <ConfirmScreen
            initial={screen.medicine}
            source={screen.source}
            photoUrl={screen.photoUrl}
            onConfirm={(medicine, flags, checked) => save(medicine, flags, checked, screen.source === 'sample')}
            onCancel={() => closeConfirm('scan')}
          />
        )}
        {screen.name === 'cabinet' && (
          <CabinetScreen items={items} onAdd={() => setScreen({ name: 'scan' })} onRemove={remove} />
        )}
      </main>

      <footer className="mt-6 border-t border-line py-6 text-soft">
        PillTwin helps you keep a list of your medicines. It does not give medical advice. Ask a
        pharmacist or doctor about your medicines.
        <span className="mt-4 block">
          This product uses publicly available data from the U.S. National Library of Medicine
          (NLM), National Institutes of Health, Department of Health and Human Services; NLM is not
          responsible for the product and does not endorse or recommend this or any other product.
        </span>
      </footer>
    </div>
  )
}

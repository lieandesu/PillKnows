import { useState } from 'react'
import { DoorClosed, DoorOpen, List, PanelsTopLeft, Plus } from 'lucide-react'
import { Package } from './Artwork'
import { remaining, dateText, type Profile } from './care'
import { nameOf } from './knowledge'
import { Connections } from './Map'
import { MedicineRow, Title } from './ui'
import type { CabinetItem } from './types'

interface Props {
  profile: Profile
  open: (m: CabinetItem) => void
  learn: (name: string) => void
  add: () => void
  showMap: () => void
  compare?: () => void
}

export function CabinetScreen({ profile, open, learn, add, showMap, compare }: Props) {
  const items = profile.items
  const [closed,setClosed] = useState(false)
  const [list, setList] = useState(false)
  const slots = Math.max(3, Math.ceil((items.length + 1) / 3) * 3)
  return (
    <div className="stack">
      <div className="between">
        <Title>My cabinet</Title>
        <button className="solid addLabel" onClick={add}>
          <Plus />Add a medicine
        </button>
      </div>
      {items.length > 0 && (
        <div className="between">
          <p className="fine">Tap a medicine to revisit it.</p>
          <div className="switch">
            <button
              className="icon"
              aria-label="Shelf view"
              aria-pressed={!list}
              onClick={() => setList(false)}
            >
              <PanelsTopLeft />
            </button>
            <button
              className="icon"
              aria-label="List view"
              aria-pressed={list}
              onClick={() => setList(true)}
            >
              <List />
            </button>
          </div>
        </div>
      )}
      {list ? (
        items.map((m) => <MedicineRow key={m.id} item={m} open={open} />)
      ) : (
        <>
        <button className="link doorToggle" aria-expanded={!closed} onClick={()=>setClosed(!closed)}>{closed?<DoorOpen/>:<DoorClosed/>}{closed?'Open':'Close'} cabinet</button>
        <div className={'cabinet'+(closed?' closed':'')} inert={closed}>
          {Array.from({ length: slots / 3 }, (_, r) => (
            <div className="shelf" key={r}>
              {[0, 1, 2].map((offset) => {
                const index = 3 * r + offset
                const m = items[index]
                return m ? (
                  <button key={m.id} onClick={() => open(m)}>
                    <Package medicine={m} />
                    <b>{nameOf(m)}</b>
                    {m.supply?.stock && <small>~{remaining(m, profile)} {m.supply.stock.unit} left</small>}
                    {m.supply?.expiry && <small>Exp. {dateText(m.supply.expiry)}</small>}
                    {m.origin === 'example' || m.sample ? (
                      <small>Example</small>
                    ) : (
                      <small>{m.dosage_form}</small>
                    )}
                  </button>
                ) : index === items.length ? (
                  <button key="add" onClick={add}>
                    <span className="slot">
                      <Plus />
                    </span>
                    Add
                  </button>
                ) : (
                  <span key={offset} />
                )
              })}
            </div>
          ))}
          <div className="handle" />
        </div></>
      )}
      {!items.length ? (
        <>
          <h2>Give your medicines a home</h2>
          <p>
            Scan or enter a label, check the details, then add it here. Medicines stay in this browser.
          </p>
          <button className="primary" onClick={add}>
            Add your first medicine
          </button>
        </>
      ) : (
        <>
          {compare && <button className="secondary" onClick={compare}>Compare my labels</button>}
          <Connections items={items} open={open} learn={learn} />
          <p className="fine">
            Connections show matching ingredient names only. They don’t assess whether medicines can be
            taken together.
          </p>
        </>
      )}
      <button className="secondary" onClick={showMap}>Explore the example map</button>
    </div>
  )
}

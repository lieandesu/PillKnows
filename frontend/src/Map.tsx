import { useState } from 'react'
import { Network, ArrowLeft, ArrowRight } from 'lucide-react'
import { Package } from './Artwork'
import { compare } from './catalog'
import { clean, exampleLabel, examples, ingredientGroups, nameOf } from './knowledge'
import type { CabinetItem } from './types'
import { Title } from './ui'

type Actions = { learn: (name: string) => void; open: (item: CabinetItem) => void }

const sample: CabinetItem[] = examples.map(({ name }) => {
  const label = exampleLabel(name)
  const checks = compare(label)
  return {
    ...label, id: 'example-' + name, origin: 'example', sample: false,
    flags: checks.flags, resolutions: checks.ingredients, checked: true, saved_at: '',
  }
})

export function ExampleMap(props: Actions) {
  return <div className="stack">
    <Title>Example cabinet</Title>
    <p>Four example labels, including two cold remedies. Nothing here is added to your cabinet until you choose to save a label.</p>
    <Connections {...props} items={sample} />
    <p className="fine">A link means the labels name the same ingredient. It does not assess whether medicines can be taken together.</p>
  </div>
}

export function Connections({ items, learn, open }: Actions & { items: CabinetItem[] }) {
  const [selected, setSelected] = useState('')
  const [page, setPage] = useState(0)
  const groups = ingredientGroups(items).filter(g => g.items.length > 1)
    .sort((a, b) => b.items.length - a.items.length)
  const center = groups.find(g => g.name === selected) ?? groups[0]
  if (!center) return null
  const pages = Math.ceil(center.items.length / 4)
  const index = Math.min(page, pages - 1)
  const visible = center.items.slice(index * 4, index * 4 + 4)
  const count = visible.length
  const split = Math.ceil(count / 2)
  const title = (name: string) => name[0].toUpperCase() + name.slice(1)
  function node(item: CabinetItem) {
    const others = groups.filter(g => g !== center && g.items.includes(item))
    return <button className="medicineNode" key={item.id} onClick={() => open(item)}>
      <Package medicine={item} />
      <b>{nameOf(item)}</b>
      <small>{others.length ? '+' + others.length + ' more links' : item.origin === 'example' ? 'Example' : item.dosage_form}</small>
    </button>
  }
  return <section className="stack relationship">
    <h2>Shared ingredients</h2>
    {groups.length > 1 && <div className="centers" role="group" aria-label="Choose an ingredient to center">
      {groups.map(g => <button key={g.name} aria-label={'Center ' + g.name}
        aria-pressed={center === g} onClick={() => { setSelected(g.name); setPage(0) }}>
        {title(g.name)} <b>{g.items.length}</b>
      </button>)}
    </div>}
    <div className="constellation" key={clean(center.name) + index}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {visible.map((m, i) => {
          const top = i < split
          const n = top ? split : count - split
          const x = n === 1 ? 50 : i % 2 === 0 ? 25 : 75
          return <g key={m.id}>
            <path d={'M50 50 Q' + x + ' 50 ' + x + ' ' + (top ? 15 : 85)} />
          </g>
        })}
      </svg>
      <div className="satellites">{visible.slice(0,split).map(node)}</div>
      <button className="hub" aria-label={center.name} onClick={() => learn(center.name)}>
        <Network size={24} /><b>{title(center.name)}</b>
        <small>{center.items.length} labels</small>
      </button>
      <div className="satellites">{visible.slice(split).map(node)}</div>
    </div>
    {pages > 1 && <div className="between">
      <button className="icon" aria-label="Previous labels" disabled={!index} onClick={() => setPage(index - 1)}><ArrowLeft /></button>
      <span>Page {index + 1} of {pages}</span>
      <button className="icon" aria-label="Next labels" disabled={index + 1 === pages} onClick={() => setPage(index + 1)}><ArrowRight /></button>
    </div>}
    <p className="fine">Tap the center to explore the ingredient or a medicine to read its label.</p>
  </section>
}

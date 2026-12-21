import { useState } from 'react'
import { BookOpen, Check, ChevronRight, Leaf, Plus, Tag, Trash2 } from 'lucide-react'
import { Connections } from './Map'
import { Package } from './Artwork'
import {
  aliasSource,
  amount,
  clean,
  findGuide,
  genericSource,
  guides,
  identity,
  ingredientGroups,
  nameOf,
  summary,
  terms,
  type Guide,
} from './knowledge'
import { labelSource, products, publisher } from './catalog'
import type { CabinetItem, Ingredient } from './types'
import { FlagNotes, MedicineRow, Notice, Source, Title } from './ui'

type Open = (item: CabinetItem) => void
type Learn = (name: string) => void

const labelFacts = 'https://www.fda.gov/drugs/understanding-over-counter-medicines/over-counter-drug-facts-label'
const labelRef = { url: labelFacts, title: 'US FDA · Reading an OTC label' }
const genericRef = { url: genericSource, title: 'US FDA · Generic drug facts' }
type Citation = { title: string; url: string }
function guideRefs(guide: Guide): Citation[] {
  const refs = [{ title: guide.publisher + ' · ' + guide.name, url: guide.url }]
  if (guide.alias) refs.push({ title: 'US FDA · Paracetamol and acetaminophen', url: aliasSource })
  return refs
}
function citations(sources: Citation[]) {
  const refs = [...new Map(sources.map(r => [r.url, r])).values()]
  function cite(url: string) {
    const index = refs.findIndex(r => r.url === url)
    if (index < 0) return null
    return <a className="marker" href={url} target="_blank" rel="noreferrer"
      aria-label={'Open source ' + (index + 1)}
      title={refs[index].title + ' · Retrieved 20 Dec 2026'}>[{index + 1}]</a>
  }
  const references = <section className="references">
    <h2>Sources</h2>
    <small>Retrieved <time dateTime="2026-12-20">20 Dec 2026</time></small>
    {refs.map((ref, i) => <Source key={ref.url} url={ref.url}>[{i + 1}] {ref.title}</Source>)}
  </section>
  return { cite, references }
}
function Definition({ term }: { term: keyof typeof terms }) {
  return (
    <details>
      <summary>{term}</summary>
      <p>{terms[term]}</p>
    </details>
  )
}
function strengthText(i: Ingredient, form: string | null) {
  const unit = clean(i.unit)
  if (!i.strength_value || i.strength_value < 0 || !unit)
    return 'The amount or unit is missing or unclear. Check the package.'
  const expanded =
    unit === 'mg' ? 'milligrams' : unit === 'mcg' ? 'micrograms' : unit === 'g' ? 'grams' : ''
  if (expanded && /^(tablet|capsule)s?$/.test(clean(form)))
    return (
      'If the label lists the amount per ' +
      clean(form).replace(/s$/, '') +
      ', each contains ' +
      i.strength_value +
      ' ' +
      expanded +
      ' of ' +
      (i.name || 'this ingredient') +
      '.'
    )
  return 'The number describes the amount per stated quantity, such as one tablet or a volume of liquid.'
}

export function Explanation({
  m,
  photo,
  learn,
  saved,
  save,
  remove,
  edit,
  showCabinet,
  manage,
}: {
  manage?: import('react').ReactNode
  m: CabinetItem
  photo?: string
  learn: Learn
  saved: boolean
  save: () => void
  remove: () => void
  edit: () => void
  showCabinet: () => void
}) {
  const [removing, setRemoving] = useState(false)
  const ref = labelSource(m)
  const linked = m.ingredients.flatMap((_, index) => {
    const guide = findGuide(identity(m,index) || '')
    return guide ? guideRefs(guide) : []
  })
  const { cite, references } = citations([
    ...(ref ? [{ title: ref.publisher + ' · ' + ref.name + ' ' + m.dosage_form + ' label', url: ref.url }] : []),
    ...linked, labelRef, genericRef,
  ])
  return (
    <div className="stack">
      <Title>Your medicine, explained</Title>
      <div className="identity">
        {photo ? <img src={photo} alt="Your label" /> : <Package medicine={m} />}
        <div>
          <small>
            {m.sample
              ? 'Developer sample'
              : m.origin === 'example'
                ? 'Example label'
                : saved
                  ? 'From your cabinet'
                  : 'Label you confirmed'}
          </small>
          <h2>{nameOf(m)}</h2>
          <p>{summary(m)} {ref && cite(ref.url)}</p>
          {m.dosage_form && <small>{m.dosage_form}</small>}
        </div>
      </div>
      {manage}
      {!ref && <Notice title="Not an exact product match">
        {linked.length ? 'The guide below describes recognized ingredients only. The product and formulation are unconfirmed.'
          : 'These are the details you confirmed. This catalog has no matching formulation.'}
      </Notice>}
      {!m.checked && (
        <Notice title="Automatic checks didn’t run">These are user-confirmed details only.</Notice>
      )}
      <FlagNotes flags={m.flags.filter(f => f.code !== 'CATALOG_GAP')} showField />
      <div className="definition">
        <Tag />
        <div>
          <h3>{ref ? 'Brand name' : 'Product name'}</h3>
          <p>{ref ? <>This name appears on the published formulation. {cite(ref.url)}</>
            : m.product_name ? 'This is the name you confirmed.' : 'No product name recorded.'}</p>
          <p>Different brands can contain the same active ingredient. {cite(genericSource)}</p>
        </div>
      </div>
      {!m.ingredients.length && (
        <Notice title="Missing ingredient">A product name alone can’t identify the ingredients.</Notice>
      )}
      {m.ingredients.map((i, j) => {
        const key = identity(m, j)
        const guide = key ? findGuide(key) : undefined
        const issue = m.flags.some((f) => ['strength','unit'].some(part => f.field === 'ingredients.' + j + '.' + part))
        return (
          <section className="panel learning" key={j}>
            <div className="definition">
              <Leaf />
              <div>
                <h3>Active ingredient{m.ingredients.length > 1 ? ' ' + (j + 1) : ''}</h3>
                <p>The substance that gives a medicine its intended effect. {cite(labelFacts)}</p>
              </div>
            </div>
            {key ? (
              <button className="ingredient" onClick={() => learn(key)}>
                {i.name} <ChevronRight size={20} />
              </button>
            ) : (
              <strong>{i.name}</strong>
            )}
            {!i.name && <p>No ingredient name recorded.</p>}
            {guide ? (
              <>
                <h3>What is {guide.name.toLowerCase()} used for?</h3>
                <p>{guide.uses} {cite(guide.url)}</p>
                {guide.alias && <p>{guide.name} is also called {guide.alias}. {cite(aliasSource)}</p>}
                {m.ingredients.length > 1 && <small>This describes the ingredient alone.</small>}
              </>
            ) : (
              <p>
                We don’t have a source-backed guide for this label entry. Check the spelling and package
                leaflet.
              </p>
            )}
            <details>
              <summary>{amount(i) ? 'What does ' + amount(i) + ' mean?' : 'What is strength?'}</summary>
              <p>
                {issue || !ref
                  ? 'Recheck the number and unit on your label first.'
                  : <>{strengthText(i, m.dosage_form)} {cite(ref.url)}</>}{' '}
                Strength is different from directions for use. {cite(labelFacts)}
              </p>
            </details>
            {guide && (
              <>
                <details>
                  <summary>{guide.name === 'Phenylephrine HCl' ? 'What did the FDA find?' : 'How does it work?'}</summary>
                  <p>{guide.mechanism} {cite(guide.url)}</p>
                </details>

              </>
            )}
          </section>
        )
      })}
      {references}
      {saved ? (
        <>
          <button className="secondary" onClick={showCabinet}>
            <Check />
            In My Cabinet
          </button>
          {removing ? (
            <div className="panel stack">
              <h3>Remove {nameOf(m)} from this browser?</h3>
              <p>This removes the label, supply and schedule. Recorded history stays in Insights.</p>
              <button className="secondary" onClick={remove}>
                Remove from cabinet
              </button>
              <button className="link" onClick={() => setRemoving(false)}>
                Keep it
              </button>
            </div>
          ) : (
            <button className="link" onClick={() => setRemoving(true)}>
              <Trash2 size={19} />
              Remove medicine
            </button>
          )}
        </>
      ) : (
        <>
          <button className="primary" onClick={save}>
            <Plus />
            Add to My Cabinet
          </button>
          <button className="link" onClick={edit}>
            Correct label details
          </button>
        </>
      )}
    </div>
  )
}

export function IngredientPage({
  name,
  items,
  open,
}: {
  name: string
  items: CabinetItem[]
  open: Open
}) {
  const guide = findGuide(name)
  const { cite, references } = citations([...(guide ? guideRefs(guide) : []), labelRef])
  const matches =
    ingredientGroups(items).find((g) => clean(g.name) === clean(guide?.name || name))?.items || []
  return (
    <div className="stack">
      <div className="eyebrow">
        <Leaf />
        Ingredient guide
      </div>
      <Title>{guide?.name || name}</Title>
      {guide ? (
        <section className="panel stack">
          {guide.alias && (
            <p className="tinted">
              <strong>{guide.alias}</strong> and {guide.name.toLowerCase()} are two names for the same
              active ingredient. {cite(aliasSource)}
            </p>
          )}
          <h2>Common uses</h2>
          <p>{guide.uses} {cite(guide.url)}</p>
          <details>
            <summary>{guide.name === 'Phenylephrine HCl' ? 'What did the FDA find?' : 'How does it work?'}</summary>
            <p>{guide.mechanism} {cite(guide.url)}</p>
          </details>
        </section>
      ) : (
        <p>No published guide is linked to this name yet. See the package leaflet for details.</p>
      )}
      <h2>In your cabinet</h2>
      {matches.length ? (
        matches.map((m) => <MedicineRow key={m.id} item={m} open={open} />)
      ) : (
        <p>No matching cabinet entries yet.</p>
      )}
      <p>The active ingredient gives a medicine its intended effect. {cite(labelFacts)}</p>
      {references}
    </div>
  )
}

export function Explore({ items, learn, open }: { items: CabinetItem[]; learn: Learn; open: Open }) {
  const [query, setQuery] = useState('')
  const [browse, setBrowse] = useState(false)
  const term = clean(query)
  const labels = products.filter(p => clean(p.name).includes(term)
    || p.ingredients.some(i => clean(i.name).includes(term)))
  const groups = ingredientGroups(items)
  const names = [...new Set([...guides.map((g) => g.name), ...groups.map((g) => g.name)])].filter(
    (name) => clean(name + ' ' + (findGuide(name)?.alias || '')).includes(clean(query)),
  )
  return (
    <div className="stack">
      <Title>Explore</Title>
      <p>Search {products.length} Philippine medicine labels by brand or active ingredient.</p>
      <input
        type="search"
        placeholder="Try Biogesic or ibuprofen"
        aria-label="Search brands and ingredients"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {!!names.length && <div>
        <h2>Ingredients</h2>
        {names.map((name) => (
          <button className="row" key={name} onClick={() => learn(name)}>
            <span className="thumb">
              <Leaf />
            </span>
            <span>
              <b>{name}</b>
              {findGuide(name)?.alias && <small>Also called {findGuide(name)?.alias}</small>}
            </span>
            <ChevronRight />
          </button>
        ))}
      </div>}
      {!term && (
        <button className="secondary" aria-expanded={browse} onClick={() => setBrowse(!browse)}>
          {browse ? 'Hide medicine labels' : 'Browse all medicine labels'}
        </button>
      )}
      {(term || browse) && !!labels.length && (
        <section className="stack">
          <h2>Medicine labels ({labels.length})</h2>
          <p className="fine">Compare the form and strength with your package. Different versions can share a brand name.</p>
          {labels.map(p => (
            <article className="panel stack" key={p.source + p.name + p.dosage_form + p.ingredients[0].strength_value}>
              <h3>{p.name} · {p.dosage_form}</h3>
              <ul>
                {p.ingredients.map(i => <li key={i.name}>{i.name} {i.strength_value} {i.unit}</li>)}
              </ul>
              <Source url={p.source}>{publisher(p.source)} · Product reference</Source>
            </article>
          ))}
        </section>
      )}
      {term && !names.length && !labels.length && (
        <p>No match in this catalog. Check the spelling or try an ingredient on your label.</p>
      )}
      <Connections items={items} learn={learn} open={open} />
      <section>
        <h2 className="eyebrow">
          <BookOpen />
          Label dictionary
        </h2>
        {(Object.keys(terms) as (keyof typeof terms)[]).map((term) => (
          <Definition key={term} term={term} />
        ))}
        <Source url={genericSource}>U.S. FDA · Generic drug facts</Source>
      </section>
    </div>
  )
}

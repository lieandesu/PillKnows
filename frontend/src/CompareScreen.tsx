import { useState } from 'react'
import { Link2, PencilLine, TriangleAlert } from 'lucide-react'
import { Package } from './Artwork'
import { labelSource } from './catalog'
import { comparePair, pendingMessage } from './comparison'
import { aliasSource, amount, clean, findGuide, nameOf, summary } from './knowledge'
import type { CabinetItem } from './types'
import { Notice, Source, Title } from './ui'
import './comparison.css'

export type LabelPair = [string, string]
interface Props {
  choices: CabinetItem[]
  samples: boolean
  recent: CabinetItem[]
  pair?: LabelPair
  select: (pair?: LabelPair) => void
  edit: (item: CabinetItem, line?: number) => void
}

export function Comparison({ choices, samples, recent, pair, select, edit }: Props) {
  const [ids, setIds] = useState<LabelPair>(() => pair ?? [choices[0].id, choices[1].id])
  const [reviewed, setReviewed] = useState(false)
  const selected = ids.map(id => choices.find(item => item.id === id)!)
  const { labels, shared, pending, incomplete } = comparePair(selected[0], selected[1])
  const needsReview = selected.some(m => m.origin === 'photo') && !reviewed
  const state = (m: CabinetItem) => recent.includes(m) ? 'Unsaved scan'
    : m.origin === 'example' ? 'Example' : m.origin === 'photo' ? 'Saved scan' : 'Saved label'
  function change(index: number, id: string) {
    setIds(index === 0 ? [id, ids[1]] : [ids[0], id])
    setReviewed(false)
  }
  return <div className="stack comparison">
    <Title>{samples ? 'Compare sample labels' : 'Compare my labels'}</Title>
    {!pair && <p>{samples
      ? 'Look for an ingredient on both labels. These examples stay out of your cabinet.'
      : 'Choose two labels to check for shared active ingredients.'}</p>}
    <div className="labelPair">
      {selected.map((m, index) => {
        const ref = labelSource(m)
        return <div className="labelChoice" key={m.id}>
          <Package medicine={m} />
          <h2>{nameOf(m)}</h2>
          <small>{samples ? m.dosage_form : state(m)}</small>
          {!pair && !samples && choices.length > 2 && <select aria-label={'Label ' + (index + 1)}
            value={m.id} onChange={event => change(index, event.target.value)}>
            {choices.map((item, i) => <option key={item.id} value={item.id} disabled={item.id === ids[1 - index]}>
              {i + 1}. {nameOf(item)} · {summary(item)} · {state(item)}
            </option>)}
          </select>}
          {!pair && <p>{m.ingredients.length} {m.ingredients.length === 1 ? 'ingredient' : 'ingredients'}</p>}
          {!pair && ref && <Source url={ref.url}>{ref.publisher}</Source>}
        </div>
      })}
    </div>
    {!pair ? <button className="primary" onClick={() => select(ids)}>Compare</button> : <>
      <section className="stack" aria-live="polite">
        {incomplete && <Notice title={pending ? pendingMessage(pending) : 'Comparison incomplete'}>
          Review the highlighted details below. Other shared ingredients may be missing.
        </Notice>}
        {shared.map(group => {
          const guide = findGuide(group.name)
          const alias = guide?.alias && labels.some(label => label.lines.some(line =>
            clean(line.ingredient.name) === clean(guide.alias)))
          return <div className="overlap" key={group.name}>
            <Link2 aria-hidden="true" />
            <div><b>Shared ingredient</b>
              <h2>{group.name}</h2>
              {alias && <><p>{guide.name} and {guide.alias} are two names for the same ingredient.</p>
                <Source url={aliasSource}>US FDA · Ingredient names</Source></>}
            </div>
          </div>
        })}
        {!shared.length && !incomplete && (needsReview
          ? <Notice title="Check both ingredient lists">
              Scans can miss whole lines. Check every active ingredient against both packages before finishing.
            </Notice>
          : <h2>No shared ingredient found in the confirmed list</h2>)}
      </section>
      <section className="stack">
        <h2>Show me on the label</h2>
        {!samples && <p>Tap a line to correct it. Confirm your changes to update the comparison.</p>}
        {labels.map(({ item, lines, pending, reason }) => {
          const ref = labelSource(item)
          return <article className="panel evidenceLines" key={item.id}>
            <h3>{nameOf(item)}</h3>
            {reason && <Notice title="Check this label">{reason}</Notice>}
            {lines.map(({ ingredient, key, index }) => {
              const match = shared.some(group => clean(group.name) === key)
              const issue = pending.has(index)
              const text = <span>
                <b>{ingredient.name || 'Missing ingredient name'} {amount(ingredient)}</b>
                {match && <span className="lineMatch"><Link2 size={18} />On both labels</span>}
                {ingredient.raw_text && <small>Scan read “{ingredient.raw_text}”</small>}
                {issue && <span className="lineIssue"><TriangleAlert size={18} />Needs confirmation</span>}
              </span>
              const style = 'labelLine' + (match ? ' matched' : '') + (issue ? ' pending' : '')
              return samples ? <div className={style} key={index}>{text}</div>
                : <button className={style} key={index} onClick={() => edit(item, index)}>
                  {text}<PencilLine size={19} aria-label={'Edit ' + nameOf(item) + ' line ' + (index + 1)} />
                </button>
            })}
            {!samples && <button className="link" onClick={() => edit(item)}>Review full label</button>}
            {ref && <Source url={ref.url}>{ref.publisher} · {ref.name}</Source>}
          </article>
        })}
      </section>
      {!shared.length && !incomplete && needsReview &&
        <button className="primary" onClick={() => { setReviewed(true); window.scrollTo(0, 0) }}>
          I checked every active ingredient on both labels
        </button>}
      {!samples && choices.length > 2 &&
        <button className="secondary" onClick={() => select()}>Choose different labels</button>}
      <p className="fine">PillKnows compares recognized names only. It can miss matches and doesn’t check for drug interactions.</p>
    </>}
  </div>
}

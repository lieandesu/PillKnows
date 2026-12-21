import { Network, TriangleAlert } from 'lucide-react'
import { compare, products, publisher } from './catalog'
import { exampleLabel, examples, guides, summary } from './knowledge'
import { Source, Title } from './ui'

const productCount = new Set(products.map(p => p.name)).size
const publishers = new Map<string, number>()
for (const product of products) {
  const name = publisher(product.source)
  publishers.set(name, (publishers.get(name) ?? 0) + 1)
}

function LabelCheck({ product }: { product: typeof examples[number] }) {
  const label = exampleLabel(product.name)
  const incomplete = {
    ...label,
    ingredients: label.ingredients.map((item, i) => i === 0 ? { ...item, strength_value: null } : item),
  }
  const complete = compare(label)
  const missing = compare(incomplete)
  const warning = missing.flags.some(f =>
    f.field === 'ingredients.0.strength' && f.code === 'STRENGTH_MISSING')
  return (
    <details>
      <summary>
        <span>{product.name}<small>{summary(label)}</small></span>
      </summary>
      <table aria-label={product.name + ' catalog checks'}>
        <thead>
          <tr><th scope="col">Label details</th><th scope="col">Catalog result</th></tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Complete {label.dosage_form?.toLowerCase()} label</th>
            <td>{complete.label_source ? 'Exact match' : 'No exact match'}</td>
          </tr>
          <tr>
            <th scope="row">{label.ingredients[0].name} with no number</th>
            <td className={warning ? 'flag' : undefined}>
              {warning && <div><TriangleAlert size={18} aria-hidden="true" /> Missing strength</div>}
              {missing.label_source ? 'Exact match' : 'No exact match'}
            </td>
          </tr>
        </tbody>
      </table>
      <Source url={product.source}>{publisher(product.source)} · {product.name} label</Source>
    </details>
  )
}

export function Evidence({ showMap }: { showMap: () => void }) {
  return (
    <div className="stack evidence">
      <Title>Evidence</Title>
      <p>PillKnows compares label details with a selection of published Philippine medicine labels.</p>
      <div className="metrics">
        <div className="metric"><strong>{products.length}</strong>Formulations</div>
        <div className="metric"><strong>{productCount}</strong>Product names</div>
        <div className="metric"><strong>{guides.length}</strong>Ingredient guides</div>
      </div>
      <section className="panel stack">
        <h2>What counts as a match?</h2>
        <p>The product name, form, active ingredients, strengths and units must all match one listed formulation.</p>
        <p>Open an example to compare a complete label with the same label after one number is removed.</p>
        <div>{examples.map(product => <LabelCheck key={product.name} product={product} />)}</div>
        <p className="statNote">These examples test the matching rules with catalog text. They don’t measure how accurately the camera reads a package.</p>
      </section>
      <section className="panel stack">
        <h2>Formulations by source</h2>
        {Array.from(publishers, ([name, count]) => (
          <div key={name} className="between"><span>{name}</span><b>{count}</b></div>
        ))}
        <p>Find each formulation and its source in Explore. The catalog covers only some products and may differ from your package.</p>
      </section>
      <section className="stack">
        <h2>Shared ingredients</h2>
        <p>The map connects labels by ingredient name. It can miss connections and doesn’t check for interactions.</p>
        <button className="secondary" onClick={showMap}><Network />Explore the example map</button>
      </section>
    </div>
  )
}

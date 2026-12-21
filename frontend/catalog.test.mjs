import assert from 'node:assert/strict'
import { runnerImport } from 'vite'

const { module: { parse } } = await runnerImport('./src/browserReader.ts')
const { module: { products, compare } } = await runnerImport('./src/catalog.ts')

assert.ok(products.length >= 80)
for (const p of products) {
  const lines = [p.name.toUpperCase(), p.dosage_form]
  const rows = p.ingredients.map(i => [i.name, i.strength_value, i.unit].join(' '))
  for (const text of [rows, [rows.slice().reverse().join(' + ')]]) {
    const label = parse([...lines, ...text])
    const checks = compare(label)
    assert.equal(checks.label_source, p.source, JSON.stringify(label))
    assert.deepEqual(checks.flags, [], p.name)
    for (const [index, ingredient] of label.ingredients.entries()) {
      for (const [key, field, code] of [
        ['strength_value', 'strength', 'STRENGTH_MISSING'],
        ['unit', 'unit', 'FIELD_UNREADABLE'],
      ]) {
        const copy = structuredClone(label)
        copy.ingredients[index][key] = null
        const result = compare(copy)
        assert.equal(result.label_source, null, p.name)
        assert.ok(result.flags.some(f => f.field === 'ingredients.' + index + '.' + field && f.code === code),
          [p.name, ingredient.name, key].join(' '))
        assert.equal(copy.ingredients[index][key], null, p.name)
      }
    }
  }
  assert.deepEqual(parse([p.name]).ingredients, [])
}
console.log('Browser reader and reference checks passed for', products.length, 'formulations')

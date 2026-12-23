import assert from 'node:assert/strict'
import { runnerImport } from 'vite'

const { module: { parse } } = await runnerImport('./src/browserReader.ts')
const { module: { products, compare } } = await runnerImport('./src/catalog.ts')
const { module: { comparePair, samplePair } } = await runnerImport('./src/comparison.ts')

const [biogesic, bioflu] = samplePair
assert.deepEqual(comparePair(biogesic, bioflu).shared.map(g => g.name), ['Paracetamol'])
assert.equal(comparePair(biogesic, bioflu).incomplete, false)
function checked(lines) {
  const label = parse(lines)
  const checks = compare(label)
  return { ...label, flags: checks.flags, resolutions: checks.ingredients, checked: true }
}
const imported = checked(['Tablet', 'ACETAMINOPHEN 500 mg'])
imported.product_name = 'Imported example'
imported.flags = compare(imported).flags
assert.equal(comparePair(imported, biogesic).shared.length, 1)
assert.equal(imported.ingredients[0].name, 'ACETAMINOPHEN')
const missing = checked(['Biogesic', 'Tablet', 'Paracetamol'])
assert.equal(comparePair(missing, bioflu).pending, 1)
assert.equal(comparePair(missing, bioflu).shared.length, 1)
const partial = checked(['Bioflu', 'Tablet', 'Phenylephrine HCl 10 mg'])
assert.equal(comparePair(partial, biogesic).incomplete, true)
assert.equal(comparePair(partial, biogesic).shared.length, 0)
const obscured = checked(['Tablet', 'Active ingredients: Paracetamol 500 mg + ??? 10 mg'])
assert.equal(obscured.ingredients[1].name, null)
assert.equal(obscured.ingredients[1].raw_text, '??? 10 mg')
assert.equal(comparePair(obscured, bioflu).pending, 1)
assert.equal(comparePair(obscured, bioflu).shared.length, 1)
for (const uncertain of [
  { ...imported, checked: false },
  { ...imported, ingredients: [] },
  { ...imported, resolutions: [{ method: 'fuzzy', ingredient: 'paracetamol', status: 'resolved' }] },
  { ...imported, ingredients: [{ ...imported.ingredients[0], name: 'Acetaminopben' }] },
]) assert.equal(comparePair(uncertain, biogesic).incomplete, true)
assert.equal(comparePair({ ...imported, resolutions: [{ method: 'fuzzy' }] }, biogesic).shared.length, 0)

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

import type { Flag, Medicine } from './types'

/** Design preview only, shown in development. Every name here is made up on purpose. */
export const sampleMedicine: Medicine = {
  product_name: 'PLACEHOLDER PRODUCT 1',
  dosage_form: null,
  ingredients: [
    {
      name: 'placeholder-ingredient-a',
      strength_value: 10,
      unit: 'mg',
      raw_text: 'placeholder-ingredient-a 10 mg',
    },
    {
      name: 'placeholder-ingredlent-b',
      strength_value: null,
      unit: null,
      raw_text: 'placeholder-ingredlent-b',
    },
  ],
}

export const sampleFlags: Flag[] = [
  { code: 'FIELD_UNREADABLE', field: 'dosage_form', reason: 'We could not read this from the photo.' },
  { code: 'NAME_UNRESOLVED', field: 'ingredients.1.name', reason: 'This name is not in our medicine lists.' },
  { code: 'STRENGTH_MISSING', field: 'ingredients.1.strength', reason: 'The number or the unit is blank.' },
]

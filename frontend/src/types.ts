/** What was read from the box. null means it could not be read. */
export interface Ingredient {
  name: string | null
  strength_value: number | null
  unit: string | null
  raw_text: string | null
}

export interface Medicine {
  product_name: string | null
  dosage_form: string | null
  ingredients: Ingredient[]
}

export type FlagCode =
  | 'NAME_UNRESOLVED'
  | 'STRENGTH_MISSING'
  | 'STRENGTH_ODD'
  | 'FIELD_UNREADABLE'
  | 'SEED_MISMATCH'

export interface Flag {
  code: FlagCode
  /** "product_name", "dosage_form", "ingredients.0.name" or "ingredients.0.strength" */
  field: string
  reason: string
}

export interface CabinetItem extends Medicine {
  id: string
  saved_at: string
  flags: Flag[]
  /** false when the checks could not run before saving */
  checked: boolean
  sample: boolean
}

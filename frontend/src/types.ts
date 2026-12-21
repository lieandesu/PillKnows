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

export interface ScanResult extends Medicine {
  review_lines?: string[] | null
}

export type FlagCode =
  | 'NAME_UNRESOLVED'
  | 'STRENGTH_MISSING'
  | 'STRENGTH_ODD'
  | 'FIELD_UNREADABLE'
  | 'SEED_MISMATCH'
  | 'CATALOG_GAP'

export interface Flag {
  code: FlagCode
  /** "product_name", "dosage_form", "ingredients.0.name" or "ingredients.0.strength" */
  field: string
  reason: string
}

export interface CabinetItem extends Medicine {
  origin?: 'photo' | 'manual' | 'example'
  resolutions?: (Resolution | null)[]
  id: string
  saved_at: string
  flags: Flag[]
  /** false when the checks could not run before saving */
  checked: boolean
  sample: boolean
}

export interface Resolution {
  status: 'resolved' | 'unresolved' | 'candidates'
  method: 'alias' | 'catalog' | 'rxnorm' | 'fuzzy' | null
  ingredient: string | null
  rxcui: string | null
}
export interface Checks {
  label_source?: string | null
  ingredients: (Resolution | null)[]
  flags: Flag[]
}

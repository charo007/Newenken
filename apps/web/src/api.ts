// Tipos y llamadas a la API. En desarrollo, Vite redirige /api al backend (ver vite.config.ts).

export type Measure = 'WEIGHT' | 'UNIT'

export interface Prices {
  kilo: string | null
  half: string | null
  quarter: string | null
  unit: string | null
}

export interface Margins {
  kilo: string
  half: string
  quarter: string
  unit: string
}

export interface CatalogProduct {
  id: number
  name: string
  type: 'SIMPLE' | 'MIX'
  measure: Measure
  usesBag: boolean
  cost: string | null
  margins: Margins
  hasCustomMargins: boolean
  prices: Prices | null
  ingredients: { name: string }[]
}

export interface CatalogCategory {
  id: number
  name: string
  products: CatalogProduct[]
}

export interface Catalog {
  bagCost: string
  /** Márgenes generales, en porcentaje sobre el precio de lista. */
  margins: Margins
  categories: CatalogCategory[]
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  const body: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    const message =
      body && typeof body === 'object' && 'message' in body
        ? String((body as { message: unknown }).message)
        : `Error ${res.status}`
    throw new Error(message)
  }
  return body as T
}

export const fetchCatalog = () => getJson<Catalog>('/api/catalog')
export const fetchHealth = () => getJson<{ status: string; db: string }>('/api/health')

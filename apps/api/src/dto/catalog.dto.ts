// DTOs de lectura del catálogo: la forma exacta del JSON que devuelve la API.
// El front tiene una copia en apps/web/src/dto/catalog.dto.ts: si cambia uno, cambia el otro.

export type ProductTypeDto = 'SIMPLE' | 'MIX'
export type MeasureDto = 'WEIGHT' | 'UNIT'

/** Márgenes en % sobre el precio de lista. */
export interface MarginsDto {
  kilo: number
  half: number
  quarter: number
  unit: number
}

/** Precios de venta calculados. Los que no corresponden a la medida del producto van en null. */
export interface PricesDto {
  kilo: number | null
  half: number | null
  quarter: number | null
  unit: number | null
}

/** Márgenes propios de un producto, en %. null = usa el margen general. */
export interface OwnMarginsDto {
  kilo: number | null
  half: number | null
  quarter: number | null
  unit: number | null
}

export interface CatalogProductDto {
  id: number
  name: string
  type: ProductTypeDto
  measure: MeasureDto
  usesBag: boolean
  /** Precio de lista (costo) por kilo o por unidad. En los mixes es el promedio de sus ingredientes. */
  cost: number | null
  /** Márgenes que se aplican: los propios del producto o los generales. */
  margins: MarginsDto
  /** Cuáles de esos márgenes son propios del producto (los demás son null). */
  ownMargins: OwnMarginsDto
  /** null si el producto todavía no tiene costo. */
  prices: PricesDto | null
  /** Nombres de los ingredientes (solo en los mixes). */
  ingredients: string[]
}

export interface CatalogCategoryDto {
  id: number
  name: string
  products: CatalogProductDto[]
}

/** Respuesta de GET /api/catalog. */
export interface CatalogDto {
  bagCost: number
  /** Márgenes generales (los que usan los productos sin margen propio). */
  margins: MarginsDto
  categories: CatalogCategoryDto[]
}

/** Respuesta de GET /api/settings. */
export interface SettingsDto {
  kiloMargin: number
  halfMargin: number
  quarterMargin: number
  unitMargin: number
  roundTo: number
  bagCost: number
}

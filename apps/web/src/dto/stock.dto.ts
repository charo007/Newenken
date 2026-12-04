// Copia de apps/api/src/dto/stock.dto.ts: si cambia uno, cambia el otro.

import type { MeasureDto } from './catalog.dto'

export interface StockProductDto {
  id: number
  name: string
  measure: MeasureDto
  /** Stock actual: gramos (por peso) o unidades (por unidad). Nunca negativo. */
  quantity: number
}

export interface StockCategoryDto {
  id: number
  name: string
  products: StockProductDto[]
}

/** Respuesta de GET /api/stock. Sin mixes: su stock es el de sus ingredientes. */
export interface StockDto {
  categories: StockCategoryDto[]
}

// Copia de apps/api/src/dto/stock.dto.ts: si cambia uno, cambia el otro.

import type { MeasureDto } from './catalog.dto'

export interface StockProductDto {
  id: number
  name: string
  measure: MeasureDto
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

/** Body de PATCH /api/stock/:id: el stock nuevo, en gramos (por peso) o unidades (por unidad). */
export interface UpdateStockDto {
  quantity: number
}

/** Un producto dentro de un cambio masivo de stock. */
export interface StockChangeDto {
  id: number
  quantity: number
}

/** Body de PATCH /api/stock. Lleva solo los productos que cambiaron. */
export interface UpdateStocksDto {
  items: StockChangeDto[]
}

/** Respuesta de los endpoints que modifican el stock. */
export interface StockUpdateResultDto {
  /** Cantidad de productos cuyo stock cambió (los que quedaron igual no cuentan). */
  updated: number
}

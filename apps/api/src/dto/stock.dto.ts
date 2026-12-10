// DTOs del stock: la forma exacta del JSON que devuelve la API.
// El front tiene una copia en apps/web/src/dto/stock.dto.ts: si cambia uno, cambia el otro.

import type { MeasureDto } from './catalog.dto.js'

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

/** Respuesta de los endpoints que modifican el stock. */
export interface StockUpdateResultDto {
  updated: number
}

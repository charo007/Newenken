// DTOs de escritura de productos y de la vista previa de precios.
// El front tiene una copia en apps/web/src/dto/product.dto.ts: si cambia uno, cambia el otro.

import type { MarginsDto, PricesDto } from './catalog.dto.js'

/**
 * Importe con punto decimal y hasta 2 decimales, como texto: "20400" o "20400.50".
 * Viaja como texto y no como número para no pasar el dinero por un float.
 */
export type MoneyString = string

/** Porcentaje con punto decimal, hasta 999.99 (lo que entra en un DECIMAL(5,2)): "35" o "35.5". */
export type PercentString = string

/** Body de PATCH /api/products/:id/cost. */
export interface UpdateProductCostDto {
  cost: MoneyString
}

/** Un producto dentro de un cambio masivo. */
export interface ProductCostChangeDto {
  id: number
  cost: MoneyString
}

/** Body de PATCH /api/products/costs. Lleva solo los productos que cambiaron. */
export interface UpdateProductCostsDto {
  items: ProductCostChangeDto[]
}

/** Márgenes propios de un producto. null = usar el margen general. */
export interface ProductMarginsDto {
  kilo: PercentString | null
  half: PercentString | null
  quarter: PercentString | null
  unit: PercentString | null
}

/** Body de PATCH /api/products/:id/margins. Lleva siempre los cuatro márgenes. */
export type UpdateProductMarginsDto = ProductMarginsDto

/** Query de GET /api/products/:id/price-preview. Un margen que no viene = margen general. */
export interface PricePreviewQueryDto {
  kilo?: PercentString
  half?: PercentString
  quarter?: PercentString
  unit?: PercentString
}

/** Respuesta de la vista previa: márgenes que se aplicarían y precios resultantes. No guarda nada. */
export interface PricePreviewDto {
  margins: MarginsDto
  /** null si el producto todavía no tiene precio de lista. */
  prices: PricesDto | null
}

/** Respuesta de los endpoints que modifican productos. */
export interface UpdateResultDto {
  /** Cantidad de productos actualizados. */
  updated: number
}

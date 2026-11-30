// DTOs de escritura de productos.
// El front tiene una copia en apps/web/src/dto/product.dto.ts: si cambia uno, cambia el otro.

/**
 * Importe con punto decimal y hasta 2 decimales, como texto: "20400" o "20400.50".
 * Viaja como texto y no como número para no pasar el dinero por un float.
 */
export type MoneyString = string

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

/** Respuesta de los dos endpoints de cambio de costo. */
export interface UpdateCostsResultDto {
  /** Cantidad de productos actualizados. */
  updated: number
}

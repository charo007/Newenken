import type { StockProductDto } from '../dto/stock.dto'
import { parseQuantityInput } from '../format'

/** Cuánto suman o restan los botones al editar el stock: 250 g por peso, 1 por unidad. */
export const STOCK_STEP = { WEIGHT: 250, UNIT: 1 } as const

/**
 * Qué pasa con lo que se escribió para un producto en el cambio masivo de stock.
 * Igual que con los precios en Productos: según `kind`, TypeScript sabe si existe `quantity` o no.
 */
export type StockDraftResult = { kind: 'unchanged' } | { kind: 'invalid' } | { kind: 'changed'; quantity: number }

export function evaluateStockDraft(product: StockProductDto, draft: string | undefined): StockDraftResult {
  if (draft === undefined) return { kind: 'unchanged' }
  const quantity = parseQuantityInput(draft, product.measure)
  if (quantity === null) return { kind: 'invalid' }
  return quantity === product.quantity ? { kind: 'unchanged' } : { kind: 'changed', quantity }
}

// Llamadas a la API. En desarrollo, Vite redirige /api al backend (ver vite.config.ts).
// Las formas de los datos (DTOs) están en src/dto/ y son copia de las de apps/api/src/dto/.

import type { CatalogDto } from './dto/catalog.dto'
import type { ApiErrorDto } from './dto/error.dto'
import type { HealthDto } from './dto/health.dto'
import type { UpdateCostsResultDto, UpdateProductCostDto, UpdateProductCostsDto } from './dto/product.dto'

/** Type guard: si devuelve true, TypeScript trata a `body` como ApiErrorDto. */
function isApiError(body: unknown): body is ApiErrorDto {
  return typeof body === 'object' && body !== null && 'message' in body
}

/**
 * Hace el pedido y devuelve el JSON. Si la API responde con error, lanza un Error con su mensaje.
 * Ojo: `as T` no verifica nada en tiempo de ejecución; por eso los DTOs se mantienen iguales a los del backend.
 */
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  const body: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    throw new Error(isApiError(body) ? body.message : `Error ${res.status}`)
  }
  return body as T
}

function getJson<T>(url: string): Promise<T> {
  return request<T>(url)
}

function patchJson<T>(url: string, body: unknown): Promise<T> {
  return request<T>(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export const fetchCatalog = () => getJson<CatalogDto>('/api/catalog')
export const fetchHealth = () => getJson<HealthDto>('/api/health')

/** Cambia el precio de lista de UN producto. */
export const updateProductCost = (id: number, body: UpdateProductCostDto) =>
  patchJson<UpdateCostsResultDto>(`/api/products/${id}/cost`, body)

/** Cambio masivo: manda solo los productos que cambiaron, en un único pedido. */
export const updateProductCosts = (body: UpdateProductCostsDto) =>
  patchJson<UpdateCostsResultDto>('/api/products/costs', body)

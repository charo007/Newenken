import { useEffect, useState } from 'react'
import { fetchPricePreview } from '../api'
import type { PricePreviewDto, PricePreviewQueryDto } from '../dto/product.dto'

/** Cuánto se espera a que el usuario deje de escribir antes de pedir la vista previa. */
const DEBOUNCE_MS = 300

/**
 * Pide a la API los precios que tendría un producto con los márgenes `query`, sin guardar nada.
 * Pasar null (por ejemplo, si hay un input inválido) deja la última vista previa como está.
 *
 * Devuelve la última vista previa y si corresponde a lo que está escrito ahora (`upToDate`).
 */
export function usePricePreview(productId: number, query: PricePreviewQueryDto | null) {
  // Guardo la respuesta junto con el pedido que la generó, para saber si está al día.
  const [result, setResult] = useState<{ key: string; preview: PricePreviewDto } | null>(null)

  // React compara las dependencias con ===. Un objeto nuevo en cada render haría correr el
  // efecto siempre; un texto se compara por su contenido.
  const key = query === null ? null : JSON.stringify(query)

  useEffect(() => {
    if (key === null) return
    const controller = new AbortController()
    // Debounce: cada tecla reinicia la espera; el pedido sale cuando se deja de escribir.
    const timer = setTimeout(() => {
      fetchPricePreview(productId, JSON.parse(key) as PricePreviewQueryDto, controller.signal)
        .then((preview) => setResult({ key, preview }))
        .catch(() => {
          // Cancelado (se siguió escribiendo) o falló: queda la vista previa anterior.
        })
    }, DEBOUNCE_MS)
    // Cleanup: React lo ejecuta antes de volver a correr el efecto o al cerrar el editor.
    // Cancela el timer y el pedido viejo, para que una respuesta lenta no pise a una nueva.
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [productId, key])

  return { preview: result?.preview ?? null, upToDate: result !== null && result.key === key }
}

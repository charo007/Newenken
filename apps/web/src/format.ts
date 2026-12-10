import type { MeasureDto } from './dto/catalog.dto'

const money = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 2,
})

export function formatMoney(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return '—'
  const n = Number(value)
  return Number.isFinite(n) ? money.format(n) : '—'
}

const percent = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })

/** Margen como "+30 %". */
export function formatMargin(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return ''
  const n = Number(value)
  return Number.isFinite(n) ? `+${percent.format(n)} %` : ''
}

/** Minúsculas y sin tildes, para buscar sin importar acentos. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

/**
 * Convierte lo que escribe el usuario en un importe para la API ("20400.50").
 * Acepta "20400", "20400,50", "20.400", "20.400,50" y "$ 20.400".
 * Devuelve null si no es un importe válido o si es 0.
 *
 * En Argentina "20.400" es veinte mil cuatrocientos, pero para JavaScript sería 20,4:
 * por eso el punto se toma como separador de miles.
 */
export function parseMoneyInput(text: string): string | null {
  let t = text.trim().replace(/[\s$]/g, '')
  if (t.includes(',')) {
    t = t.replace(/\./g, '').replace(',', '.') // 20.400,50 → 20400.50
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replace(/\./g, '') // 20.400 → 20400
  }
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(t) || Number(t) === 0) return null
  return t
}

/**
 * Limpia lo que se escribe en un input de precio, tecla a tecla: deja dígitos, puntos de miles
 * y una sola coma decimal con hasta 2 decimales. Así no se pueden escribir letras ni signos.
 */
export function sanitizeMoneyInput(text: string): string {
  const [whole, ...rest] = text.replace(/[^\d.,]/g, '').split(',')
  if (rest.length === 0) return whole
  return `${whole || '0'},${rest.join('').replace(/\./g, '').slice(0, 2)}`
}

/** Precio de lista → texto para precargar un input: 20400.5 → "20400,50", 20400 → "20400". */
export function toMoneyInput(cost: number | null): string {
  if (cost === null) return ''
  return cost.toFixed(2).replace(/\.00$/, '').replace('.', ',')
}

/** Lo que escribió el usuario en un input de margen. */
export type PercentInput =
  | { kind: 'general' } // vacío → usar el margen general
  | { kind: 'own'; value: string } // "35" o "35,5" → "35.5", listo para la API
  | { kind: 'invalid' }

/** Lee un porcentaje escrito a mano: acepta "35", "35,5", "35.5" y "35 %". */
export function parsePercentInput(text: string): PercentInput {
  const t = text.trim().replace('%', '').trim().replace(',', '.')
  if (t === '') return { kind: 'general' }
  return /^\d{1,3}(\.\d{1,2})?$/.test(t) ? { kind: 'own', value: t } : { kind: 'invalid' }
}

/** Margen → texto para precargar un input: 35 → "35", 35.5 → "35,5", null → "". */
export function toPercentInput(margin: number | null): string {
  return margin === null ? '' : percent.format(margin).replace(/\./g, '')
}

const kilos = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 3 })

/**
 * Cantidad de stock para mostrar. Por peso llega en gramos y se muestra en kilos
 * (1 kg = 1000 g): 1250 → "1,25 kg". Por unidad: 3 → "3 u.".
 */
export function formatQuantity(quantity: number, measure: MeasureDto): string {
  return measure === 'WEIGHT' ? `${kilos.format(quantity / 1000)} kg` : `${quantity} u.`
}

/** Stock → texto para precargar un input: por peso en kilos (1250 → "1,25"), por unidad tal cual (3 → "3"). */
export function toQuantityInput(quantity: number, measure: MeasureDto): string {
  return measure === 'WEIGHT' ? kilos.format(quantity / 1000).replace(/\./g, '') : String(quantity)
}

/**
 * Lee una cantidad escrita a mano y la devuelve como la espera la API: gramos (por peso) o unidades.
 * Por peso se escribe en kilos, con coma o punto y hasta 3 decimales (un gramo): "1,25" → 1250.
 * Por unidad, solo enteros: "3" → 3. Devuelve null si no es válida o es negativa.
 */
export function parseQuantityInput(text: string, measure: MeasureDto): number | null {
  const t = text.trim().replace(/\s*(kg|u\.?)$/i, '').replace(',', '.')
  if (measure === 'UNIT') return /^\d{1,9}$/.test(t) ? Number(t) : null
  if (!/^\d{1,6}(\.\d{0,3})?$/.test(t)) return null // "1," vale como 1 kg
  // Se arma con texto y no con Number(t) * 1000, que con floats da cosas como 1.005 * 1000 = 1004.9999…
  const [whole, decimals = ''] = t.split('.')
  return Number(whole) * 1000 + Number(decimals.padEnd(3, '0'))
}

/**
 * Limpia lo que se escribe en un input de cantidad, tecla a tecla: deja solo números.
 * Por peso también una coma decimal (el punto se cambia por coma) con hasta 3 decimales: "1,250".
 * Por unidad, solo dígitos. Así no se pueden escribir letras, signos ni un segundo separador.
 */
export function sanitizeQuantityInput(text: string, measure: MeasureDto): string {
  if (measure === 'UNIT') return text.replace(/\D/g, '')
  const [whole, ...rest] = text.replace(/\./g, ',').replace(/[^\d,]/g, '').split(',')
  if (rest.length === 0) return whole
  return `${whole || '0'},${rest.join('').slice(0, 3)}` // ",5" → "0,5"
}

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

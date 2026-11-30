const money = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 2,
})

export function formatMoney(value: string | null | undefined): string {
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

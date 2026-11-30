/**
 * Motor de precios de Newenken.
 *
 * Funciones puras: no usan la base de datos ni ninguna librería. Las reglas
 * están explicadas en docs/business-rules.md.
 *
 *   kilo   = costo × (1 + margen kilo)
 *   medio  = costo × (1 + margen medio)  ÷ 2
 *   cuarto = costo × (1 + margen cuarto) ÷ 4
 *   unidad = costo × (1 + margen unidad)
 *
 * A cada precio se le suma el costo de la bolsa (si el producto la usa) y el
 * resultado se redondea a un múltiplo de `roundTo` pesos. En el modo 'hundred'
 * después se lleva a la centena (ver `roundToHundred`).
 *
 * Todo el cálculo se hace con enteros (BigInt), nunca con decimales de punto
 * flotante, para que no haya errores de redondeo con el dinero.
 */

/** Acepta un número, un texto o un Decimal de Prisma (cualquier objeto con `toFixed`). */
export type Decimalish = number | string | { toFixed(decimalPlaces?: number): string }

export type Measure = 'WEIGHT' | 'UNIT'

/**
 * 'nearest': al múltiplo más cercano (la mitad hacia arriba).
 * 'up': siempre hacia arriba.
 * 'hundred': hacia arriba al múltiplo de `roundTo` y después a la centena
 *   (menos de 50 baja, más de 50 sube, 50 justo queda igual).
 */
export type RoundingMode = 'nearest' | 'up' | 'hundred'

export interface PricingSettings {
  kiloMargin: Decimalish
  halfMargin: Decimalish
  quarterMargin: Decimalish
  unitMargin: Decimalish
  /** Los precios se redondean a múltiplos de este valor en pesos. 0 = sin redondeo (centavos). */
  roundTo: number
}

export interface PricingProduct {
  measure: Measure
  /** Costo por kilo (WEIGHT) o por unidad (UNIT). null = todavía sin costo. */
  cost: Decimalish | null
  usesBag: boolean
  /** Márgenes propios del producto. null o ausente = se usa el margen general. */
  kiloMargin?: Decimalish | null
  halfMargin?: Decimalish | null
  quarterMargin?: Decimalish | null
  unitMargin?: Decimalish | null
}

export interface Prices {
  kilo?: number
  half?: number
  quarter?: number
  unit?: number
}

export interface EffectiveMargins {
  kilo: number
  half: number
  quarter: number
  unit: number
  /** true si el producto tiene al menos un margen propio. */
  custom: boolean
}

// Los importes se manejan en diezmilésimos de peso; los márgenes, en centésimas de punto porcentual.
const MONEY_DECIMALS = 4
const MONEY_UNIT = 10_000n // 1 peso
const PERCENT_DECIMALS = 2
const PERCENT_BASE = 10_000n // 100,00 %
const CENT = 100n // 0,01 peso

function toScaled(value: Decimalish, decimals: number): bigint {
  const text = typeof value === 'string' ? value.trim() : value.toFixed(decimals)
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(text)
  if (!match) throw new RangeError(`Número decimal inválido: "${text}"`)
  const [, sign, whole, fraction = ''] = match
  const padded = (fraction + '0'.repeat(decimals)).slice(0, decimals)
  let scaled = BigInt(whole + padded)
  // Si el texto trae más decimales de los necesarios, se redondea (mitad hacia arriba).
  if (fraction.length > decimals && fraction.charCodeAt(decimals) >= 53) scaled += 1n
  return sign === '-' ? -scaled : scaled
}

function scaledToString(value: bigint, decimals: number): string {
  const negative = value < 0n
  const digits = (negative ? -value : value).toString().padStart(decimals + 1, '0')
  const whole = digits.slice(0, digits.length - decimals)
  const fraction = digits.slice(digits.length - decimals)
  return `${negative ? '-' : ''}${whole}.${fraction}`
}

/** Divide dos enteros no negativos y redondea según el modo ('hundred' redondea hacia arriba). */
function divide(numerator: bigint, denominator: bigint, mode: RoundingMode): bigint {
  if (mode === 'up' || mode === 'hundred') return (numerator + denominator - 1n) / denominator
  return (numerator * 2n + denominator) / (denominator * 2n)
}

function toNumber(value: Decimalish): number {
  return Number(typeof value === 'number' ? value : typeof value === 'string' ? value : value.toFixed(4))
}

function roundingUnit(roundTo: number): bigint {
  if (!Number.isInteger(roundTo) || roundTo < 0) {
    throw new RangeError(`roundTo tiene que ser un entero mayor o igual a 0 (recibido: ${roundTo})`)
  }
  return roundTo > 0 ? BigInt(roundTo) * MONEY_UNIT : CENT
}

const HUNDRED = 100n * MONEY_UNIT
const FIFTY = 50n * MONEY_UNIT

/**
 * Lleva un importe (en diezmilésimos de peso) a la centena: si lo que pasa de
 * la centena es menos de $50 baja, si es más de $50 sube y si es $50 justo
 * queda igual. Ej.: 7.520 → 7.500 · 7.570 → 7.600 · 14.450 → 14.450.
 * Los importes menores a $100 no se tocan, para no llevar un precio a $0.
 */
function roundToHundred(value: bigint): bigint {
  if (value < HUNDRED) return value
  const rest = value % HUNDRED
  if (rest < FIFTY) return value - rest
  if (rest > FIFTY) return value - rest + HUNDRED
  return value
}

/**
 * Precio de una presentación, con un único redondeo al final.
 * `divisor` es 1 para kilo y unidad, 2 para medio y 4 para cuarto.
 */
function priceFor(
  cost: bigint,
  margin: bigint,
  divisor: bigint,
  bag: bigint,
  unit: bigint,
  mode: RoundingMode,
): number {
  const denominator = PERCENT_BASE * divisor
  const numerator = cost * (PERCENT_BASE + margin) + bag * denominator
  const rounded = divide(numerator, denominator * unit, mode) * unit
  const final = mode === 'hundred' ? roundToHundred(rounded) : rounded
  return Number(final) / Number(MONEY_UNIT)
}

/** Márgenes que se aplican a un producto: los propios, o los generales si no tiene. */
export function effectiveMargins(product: PricingProduct, settings: PricingSettings): EffectiveMargins {
  const pick = (own: Decimalish | null | undefined, general: Decimalish) => toNumber(own ?? general)
  return {
    kilo: pick(product.kiloMargin, settings.kiloMargin),
    half: pick(product.halfMargin, settings.halfMargin),
    quarter: pick(product.quarterMargin, settings.quarterMargin),
    unit: pick(product.unitMargin, settings.unitMargin),
    custom: [product.kiloMargin, product.halfMargin, product.quarterMargin, product.unitMargin].some(
      (margin) => margin != null,
    ),
  }
}

/**
 * Precios de venta de un producto.
 * Devuelve null si el producto todavía no tiene costo.
 *
 * @param bagCost costo total de bolsa que se suma a cada precio (suma de los insumos que se suman al precio)
 */
export function computePrices(
  product: PricingProduct,
  settings: PricingSettings,
  bagCost: Decimalish = 0,
  mode: RoundingMode = 'nearest',
): Prices | null {
  if (product.cost == null) return null

  const cost = toScaled(product.cost, MONEY_DECIMALS)
  if (cost < 0n) throw new RangeError('El costo no puede ser negativo')

  const bag = product.usesBag ? toScaled(bagCost, MONEY_DECIMALS) : 0n
  const unit = roundingUnit(settings.roundTo)
  const margins = {
    kilo: toScaled(product.kiloMargin ?? settings.kiloMargin, PERCENT_DECIMALS),
    half: toScaled(product.halfMargin ?? settings.halfMargin, PERCENT_DECIMALS),
    quarter: toScaled(product.quarterMargin ?? settings.quarterMargin, PERCENT_DECIMALS),
    unit: toScaled(product.unitMargin ?? settings.unitMargin, PERCENT_DECIMALS),
  }

  if (product.measure === 'UNIT') {
    return { unit: priceFor(cost, margins.unit, 1n, bag, unit, mode) }
  }
  return {
    kilo: priceFor(cost, margins.kilo, 1n, bag, unit, mode),
    half: priceFor(cost, margins.half, 2n, bag, unit, mode),
    quarter: priceFor(cost, margins.quarter, 4n, bag, unit, mode),
  }
}

/**
 * Costo por kilo de un mix: el promedio de los costos de sus ingredientes
 * (las partes son iguales). Devuelve null si el mix no tiene ingredientes o
 * si a alguno le falta el costo. El resultado es un texto con 4 decimales.
 */
export function mixCost(ingredientCosts: ReadonlyArray<Decimalish | null>): string | null {
  if (ingredientCosts.length === 0 || ingredientCosts.some((cost) => cost == null)) return null
  const total = ingredientCosts.reduce<bigint>((sum, cost) => sum + toScaled(cost as Decimalish, MONEY_DECIMALS), 0n)
  const average = divide(total, BigInt(ingredientCosts.length), 'nearest')
  return scaledToString(average, MONEY_DECIMALS)
}

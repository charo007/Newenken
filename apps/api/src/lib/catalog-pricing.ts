// Puente entre la base de datos y el motor de precios (pricing.ts).
// Lo usan el catálogo y la vista previa de márgenes: así los dos calculan exactamente igual.

import { prisma } from './prisma.js'
import { computePrices, effectiveMargins, mixCost } from './pricing.js'
import type { Decimalish, Measure, PricingProduct, PricingSettings, Prices } from './pricing.js'
import type { MarginsDto, OwnMarginsDto, PricesDto } from '../dto/catalog.dto.js'

/**
 * Los precios se redondean hacia arriba al múltiplo de Settings.roundTo y
 * después a la centena (menos de $50 baja, más de $50 sube, $50 queda).
 */
export const ROUNDING_MODE = 'hundred' as const

function serviceUnavailable(message: string) {
  return Object.assign(new Error(message), { statusCode: 503 })
}

/** Configuración general y costo de bolsa: lo que se necesita para calcular cualquier precio. */
export interface PricingContext {
  settings: PricingSettings
  bagCost: Decimalish
}

export async function loadPricingContext(): Promise<PricingContext> {
  const settings = await prisma.settings.findUnique({ where: { id: 1 } })
  if (!settings) {
    throw serviceUnavailable('Falta la configuración inicial. Cargá los datos iniciales con: pnpm run db:seed')
  }
  // La bolsa que se suma al precio es la suma de los insumos marcados como "suma al precio".
  const bag = await prisma.supply.aggregate({ _sum: { unitCost: true }, where: { addsToPrice: true } })
  return { settings, bagCost: bag._sum.unitCost ?? 0 }
}

/** Márgenes generales de la configuración, como DTO. */
export function generalMarginsDto(settings: PricingSettings): MarginsDto {
  return {
    kilo: Number(settings.kiloMargin.toString()),
    half: Number(settings.halfMargin.toString()),
    quarter: Number(settings.quarterMargin.toString()),
    unit: Number(settings.unitMargin.toString()),
  }
}

/** `include` de Prisma para traer un producto con lo necesario para calcular su precio. */
export const productPricingInclude = { mixIngredients: { include: { ingredient: true } } } as const

/** Lo que necesita priceProduct de un producto de la base (con sus ingredientes, si es mix). */
export interface ProductForPricing {
  type: 'SIMPLE' | 'MIX'
  measure: Measure
  cost: Decimalish | null
  usesBag: boolean
  kiloMargin: Decimalish | null
  halfMargin: Decimalish | null
  quarterMargin: Decimalish | null
  unitMargin: Decimalish | null
  mixIngredients: { ingredient: { cost: Decimalish | null } }[]
}

/** Márgenes propios que reemplazan a los guardados (para la vista previa). null = margen general. */
export interface MarginOverrides {
  kilo: Decimalish | null
  half: Decimalish | null
  quarter: Decimalish | null
  unit: Decimalish | null
}

/** Resultado del cálculo de un producto, ya en la forma de los DTOs. */
export interface ProductPricing {
  /** Precio de lista. En los mixes, el promedio de sus ingredientes. */
  cost: number | null
  /** Márgenes que se aplican (propios o generales). */
  margins: MarginsDto
  /** Márgenes propios; null = usa el general. */
  ownMargins: OwnMarginsDto
  prices: PricesDto | null
}

function toNumberOrNull(value: Decimalish | null | undefined): number | null {
  return value == null ? null : Number(value.toString())
}

/** Pasa los precios calculados al DTO: los que no corresponden a la medida van en null. */
function toPricesDto(prices: Prices | null): PricesDto | null {
  if (!prices) return null
  return {
    kilo: prices.kilo ?? null,
    half: prices.half ?? null,
    quarter: prices.quarter ?? null,
    unit: prices.unit ?? null,
  }
}

/**
 * Calcula precio de lista, márgenes y precios de venta de un producto.
 * Si se pasan `overrides`, se usan esos márgenes propios en lugar de los guardados.
 */
export function priceProduct(
  product: ProductForPricing,
  context: PricingContext,
  overrides?: MarginOverrides,
): ProductPricing {
  // El costo de un mix no se guarda: es el promedio del costo de sus ingredientes.
  const cost =
    product.type === 'MIX' ? mixCost(product.mixIngredients.map((row) => row.ingredient.cost)) : product.cost

  const own: MarginOverrides = overrides ?? {
    kilo: product.kiloMargin,
    half: product.halfMargin,
    quarter: product.quarterMargin,
    unit: product.unitMargin,
  }

  const pricingProduct: PricingProduct = {
    measure: product.measure,
    cost,
    usesBag: product.usesBag,
    kiloMargin: own.kilo,
    halfMargin: own.half,
    quarterMargin: own.quarter,
    unitMargin: own.unit,
  }
  const margins = effectiveMargins(pricingProduct, context.settings)

  return {
    cost: toNumberOrNull(cost),
    margins: { kilo: margins.kilo, half: margins.half, quarter: margins.quarter, unit: margins.unit },
    ownMargins: {
      kilo: toNumberOrNull(own.kilo),
      half: toNumberOrNull(own.half),
      quarter: toNumberOrNull(own.quarter),
      unit: toNumberOrNull(own.unit),
    },
    prices: toPricesDto(computePrices(pricingProduct, context.settings, context.bagCost, ROUNDING_MODE)),
  }
}

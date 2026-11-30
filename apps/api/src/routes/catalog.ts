import type { FastifyInstance } from 'fastify'
import { prisma } from '../lib/prisma.js'
import { computePrices, effectiveMargins, mixCost } from '../lib/pricing.js'
import type { PricingProduct, PricingSettings, Prices } from '../lib/pricing.js'
import type { CatalogDto, PricesDto, SettingsDto } from '../dto/catalog.dto.js'

/**
 * Los precios se redondean hacia arriba al múltiplo de Settings.roundTo y
 * después a la centena (menos de $50 baja, más de $50 sube, $50 queda).
 */
const ROUNDING_MODE = 'hundred' as const

function serviceUnavailable(message: string) {
  return Object.assign(new Error(message), { statusCode: 503 })
}

/** Configuración y costo de bolsa que se necesitan para calcular cualquier precio. */
async function loadPricingContext() {
  const settings = await prisma.settings.findUnique({ where: { id: 1 } })
  if (!settings) {
    throw serviceUnavailable('Falta la configuración inicial. Cargá los datos iniciales con: npm run db:seed')
  }
  // La bolsa que se suma al precio es la suma de los insumos marcados como "suma al precio".
  const bag = await prisma.supply.aggregate({ _sum: { unitCost: true }, where: { addsToPrice: true } })
  return { settings, bagCost: bag._sum.unitCost ?? 0 }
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

export default async function catalogRoutes(app: FastifyInstance) {
  /** Márgenes generales, redondeo y costo de bolsa. */
  app.get('/api/settings', async (): Promise<SettingsDto> => {
    const { settings, bagCost } = await loadPricingContext()
    return {
      kiloMargin: Number(settings.kiloMargin),
      halfMargin: Number(settings.halfMargin),
      quarterMargin: Number(settings.quarterMargin),
      unitMargin: Number(settings.unitMargin),
      roundTo: settings.roundTo,
      bagCost: Number(bagCost.toString()),
    }
  })

  /** Productos agrupados por categoría, con el costo y los precios de venta ya calculados. */
  app.get('/api/catalog', async (): Promise<CatalogDto> => {
    const { settings, bagCost } = await loadPricingContext()
    const pricingSettings: PricingSettings = settings

    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        products: {
          where: { active: true, isCustom: false },
          orderBy: { name: 'asc' },
          include: { mixIngredients: { include: { ingredient: true } } },
        },
      },
    })

    return {
      bagCost: Number(bagCost.toString()),
      // Márgenes generales (los que usan los productos sin margen propio).
      margins: {
        kilo: Number(settings.kiloMargin),
        half: Number(settings.halfMargin),
        quarter: Number(settings.quarterMargin),
        unit: Number(settings.unitMargin),
      },
      categories: categories
        .filter((category) => category.products.length > 0)
        .map((category) => ({
          id: category.id,
          name: category.name,
          products: category.products.map((product) => {
            const isMix = product.type === 'MIX'
            // El costo de un mix no se guarda: es el promedio del costo de sus ingredientes.
            const cost = isMix ? mixCost(product.mixIngredients.map((row) => row.ingredient.cost)) : product.cost

            const pricingProduct: PricingProduct = {
              measure: product.measure,
              cost,
              usesBag: product.usesBag,
              kiloMargin: product.kiloMargin,
              halfMargin: product.halfMargin,
              quarterMargin: product.quarterMargin,
              unitMargin: product.unitMargin,
            }
            const margins = effectiveMargins(pricingProduct, pricingSettings)

            return {
              id: product.id,
              name: product.name,
              type: product.type,
              measure: product.measure,
              usesBag: product.usesBag,
              cost: cost == null ? null : Number(cost.toString()),
              margins: { kilo: margins.kilo, half: margins.half, quarter: margins.quarter, unit: margins.unit },
              hasCustomMargins: margins.custom,
              prices: toPricesDto(computePrices(pricingProduct, pricingSettings, bagCost, ROUNDING_MODE)),
              ingredients: isMix ? product.mixIngredients.map((row) => row.ingredient.name).sort() : [],
            }
          }),
        })),
    }
  })
}

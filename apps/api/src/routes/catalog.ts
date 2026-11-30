import type { FastifyInstance } from 'fastify'
import { prisma } from '../lib/prisma.js'
import { generalMarginsDto, loadPricingContext, priceProduct, productPricingInclude } from '../lib/catalog-pricing.js'
import type { CatalogDto, SettingsDto } from '../dto/catalog.dto.js'

export default async function catalogRoutes(app: FastifyInstance) {
  /** Márgenes generales, redondeo y costo de bolsa. */
  app.get('/api/settings', async (): Promise<SettingsDto> => {
    const { settings, bagCost } = await loadPricingContext()
    const general = generalMarginsDto(settings)
    return {
      kiloMargin: general.kilo,
      halfMargin: general.half,
      quarterMargin: general.quarter,
      unitMargin: general.unit,
      roundTo: settings.roundTo,
      bagCost: Number(bagCost.toString()),
    }
  })

  /** Productos agrupados por categoría, con el precio de lista y los precios de venta ya calculados. */
  app.get('/api/catalog', async (): Promise<CatalogDto> => {
    const context = await loadPricingContext()

    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        products: {
          where: { active: true, isCustom: false },
          orderBy: { name: 'asc' },
          include: productPricingInclude,
        },
      },
    })

    return {
      bagCost: Number(context.bagCost.toString()),
      // Márgenes generales (los que usan los productos sin margen propio).
      margins: generalMarginsDto(context.settings),
      categories: categories
        .filter((category) => category.products.length > 0)
        .map((category) => ({
          id: category.id,
          name: category.name,
          products: category.products.map((product) => {
            const pricing = priceProduct(product, context)
            return {
              id: product.id,
              name: product.name,
              type: product.type,
              measure: product.measure,
              usesBag: product.usesBag,
              cost: pricing.cost,
              margins: pricing.margins,
              ownMargins: pricing.ownMargins,
              prices: pricing.prices,
              ingredients:
                product.type === 'MIX' ? product.mixIngredients.map((row) => row.ingredient.name).sort() : [],
            }
          }),
        })),
    }
  })
}

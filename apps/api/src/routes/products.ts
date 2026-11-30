import type { FastifyInstance } from 'fastify'
import { prisma } from '../lib/prisma.js'
import { loadPricingContext, priceProduct, productPricingInclude } from '../lib/catalog-pricing.js'
import type {
  PricePreviewDto,
  PricePreviewQueryDto,
  ProductCostChangeDto,
  UpdateProductCostDto,
  UpdateProductCostsDto,
  UpdateProductMarginsDto,
  UpdateResultDto,
} from '../dto/product.dto.js'

/**
 * Validación (JSON Schema) de un importe: hasta 10 enteros y 2 decimales, con punto.
 * Es lo que entra en un DECIMAL(12,2). Fastify la aplica antes de llamar al handler.
 */
const moneySchema = { type: 'string', pattern: '^\\d{1,10}(\\.\\d{1,2})?$' } as const

/** Porcentaje: hasta 3 enteros y 2 decimales, con punto. Es lo que entra en un DECIMAL(5,2). */
const percentSchema = { type: 'string', pattern: '^\\d{1,3}(\\.\\d{1,2})?$' } as const

/** Un porcentaje o null (null = usar el margen general). `pattern` solo se aplica a los textos. */
const nullablePercentSchema = { type: ['string', 'null'], pattern: percentSchema.pattern } as const

/** `:id` de la URL: entero positivo. */
const idParamsSchema = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'integer', minimum: 1 } },
} as const

const costChangeSchema = {
  type: 'object',
  required: ['id', 'cost'],
  additionalProperties: false,
  properties: { id: { type: 'integer', minimum: 1 }, cost: moneySchema },
} as const

function httpError(statusCode: number, message: string) {
  return Object.assign(new Error(message), { statusCode })
}

/** Trae un producto con lo necesario para calcular su precio. 404 si no existe. */
async function findProductForPricing(id: number) {
  const product = await prisma.product.findUnique({ where: { id }, include: productPricingInclude })
  if (!product) throw httpError(404, `No existe el producto ${id}`)
  return product
}

/**
 * Verifica, antes de escribir nada, que los costos no sean 0 y que todos los
 * productos existan y no sean mixes (el costo de un mix se calcula, no se guarda).
 */
async function assertEditable(changes: ProductCostChangeDto[]) {
  if (changes.some((change) => /^0+(\.0+)?$/.test(change.cost))) {
    throw httpError(400, 'El precio de lista tiene que ser mayor a 0')
  }

  const ids = changes.map((change) => change.id)
  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, type: true },
  })

  const missing = ids.filter((id) => !products.some((product) => product.id === id))
  if (missing.length > 0) {
    throw httpError(404, `No existen los productos: ${missing.join(', ')}`)
  }

  const mixes = products.filter((product) => product.type === 'MIX')
  if (mixes.length > 0) {
    throw httpError(400, `El costo de un mix se calcula, no se edita: ${mixes.map((m) => m.name).join(', ')}`)
  }
}

export default async function productRoutes(app: FastifyInstance) {
  /** Cambia el precio de lista (costo) de UN producto. */
  app.patch<{ Params: { id: number }; Body: UpdateProductCostDto }>(
    '/api/products/:id/cost',
    {
      schema: {
        params: idParamsSchema,
        body: {
          type: 'object',
          required: ['cost'],
          additionalProperties: false,
          properties: { cost: moneySchema },
        },
      },
    },
    async (request): Promise<UpdateResultDto> => {
      const { id } = request.params
      const { cost } = request.body
      await assertEditable([{ id, cost }])
      await prisma.product.update({ where: { id }, data: { cost } })
      return { updated: 1 }
    },
  )

  /**
   * Cambio masivo: recibe solo los productos que cambiaron y los guarda en una
   * sola transacción (se guardan todos o ninguno).
   */
  app.patch<{ Body: UpdateProductCostsDto }>(
    '/api/products/costs',
    {
      schema: {
        body: {
          type: 'object',
          required: ['items'],
          additionalProperties: false,
          properties: {
            items: { type: 'array', minItems: 1, maxItems: 1000, items: costChangeSchema },
          },
        },
      },
    },
    async (request): Promise<UpdateResultDto> => {
      const { items } = request.body
      if (new Set(items.map((item) => item.id)).size !== items.length) {
        throw httpError(400, 'Hay productos repetidos en la lista')
      }
      await assertEditable(items)
      await prisma.$transaction(
        items.map(({ id, cost }) => prisma.product.update({ where: { id }, data: { cost } })),
      )
      return { updated: items.length }
    },
  )

  /**
   * Vista previa: calcula los precios de un producto con otros márgenes, SIN guardar nada.
   * Es GET porque solo lee. Ej.: /api/products/12/price-preview?kilo=35&half=40
   * Un margen que no viene en la URL = margen general.
   */
  app.get<{ Params: { id: number }; Querystring: PricePreviewQueryDto }>(
    '/api/products/:id/price-preview',
    {
      schema: {
        params: idParamsSchema,
        querystring: {
          type: 'object',
          additionalProperties: false,
          properties: { kilo: percentSchema, half: percentSchema, quarter: percentSchema, unit: percentSchema },
        },
      },
    },
    async (request): Promise<PricePreviewDto> => {
      const product = await findProductForPricing(request.params.id)
      const context = await loadPricingContext()
      const { kilo, half, quarter, unit } = request.query
      const pricing = priceProduct(product, context, {
        kilo: kilo ?? null,
        half: half ?? null,
        quarter: quarter ?? null,
        unit: unit ?? null,
      })
      return { margins: pricing.margins, prices: pricing.prices }
    },
  )

  /** Guarda los márgenes propios de un producto. null = volver al margen general. */
  app.patch<{ Params: { id: number }; Body: UpdateProductMarginsDto }>(
    '/api/products/:id/margins',
    {
      schema: {
        params: idParamsSchema,
        body: {
          type: 'object',
          required: ['kilo', 'half', 'quarter', 'unit'],
          additionalProperties: false,
          properties: {
            kilo: nullablePercentSchema,
            half: nullablePercentSchema,
            quarter: nullablePercentSchema,
            unit: nullablePercentSchema,
          },
        },
      },
    },
    async (request): Promise<UpdateResultDto> => {
      const { id } = request.params
      await findProductForPricing(id)
      const { kilo, half, quarter, unit } = request.body
      await prisma.product.update({
        where: { id },
        data: { kiloMargin: kilo, halfMargin: half, quarterMargin: quarter, unitMargin: unit },
      })
      return { updated: 1 }
    },
  )
}

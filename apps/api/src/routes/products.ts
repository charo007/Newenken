import type { FastifyInstance } from 'fastify'
import { prisma } from '../lib/prisma.js'
import type {
  ProductCostChangeDto,
  UpdateCostsResultDto,
  UpdateProductCostDto,
  UpdateProductCostsDto,
} from '../dto/product.dto.js'

/**
 * Validación (JSON Schema) de un importe: hasta 10 enteros y 2 decimales, con punto.
 * Es lo que entra en un DECIMAL(12,2). Fastify la aplica antes de llamar al handler.
 */
const moneySchema = { type: 'string', pattern: '^\\d{1,10}(\\.\\d{1,2})?$' } as const

const costChangeSchema = {
  type: 'object',
  required: ['id', 'cost'],
  additionalProperties: false,
  properties: { id: { type: 'integer', minimum: 1 }, cost: moneySchema },
} as const

function httpError(statusCode: number, message: string) {
  return Object.assign(new Error(message), { statusCode })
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
        params: {
          type: 'object',
          required: ['id'],
          properties: { id: { type: 'integer', minimum: 1 } },
        },
        body: {
          type: 'object',
          required: ['cost'],
          additionalProperties: false,
          properties: { cost: moneySchema },
        },
      },
    },
    async (request): Promise<UpdateCostsResultDto> => {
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
    async (request): Promise<UpdateCostsResultDto> => {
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
}

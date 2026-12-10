import type { FastifyInstance } from 'fastify'
import { httpError, idParamsSchema } from '../lib/http.js'
import { prisma } from '../lib/prisma.js'
import type { StockDto, StockUpdateResultDto, UpdateStockDto, UpdateStocksDto } from '../dto/stock.dto.js'

/**
 * Stock en gramos o unidades: entero, nunca negativo.
 * El tope (mil toneladas) solo está para frenar un número absurdo; entra de sobra en el DECIMAL(12,2).
 */
const quantitySchema = { type: 'integer', minimum: 0, maximum: 1_000_000_000 } as const

const stockChangeSchema = {
  type: 'object',
  required: ['id', 'quantity'],
  additionalProperties: false,
  properties: { id: { type: 'integer', minimum: 1 }, quantity: quantitySchema },
} as const

/** Cliente de Prisma dentro de una transacción (el que recibe el callback de `$transaction`). */
type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]

/**
 * Deja el stock de un producto en `quantity`. No pisa ningún número: el stock es la suma de los
 * movimientos, así que se agrega un ajuste (ADJUSTMENT) por la diferencia. Si no hay diferencia,
 * no se agrega nada. Devuelve true si el stock cambió.
 */
async function setStock(tx: Tx, productId: number, quantity: number): Promise<boolean> {
  const product = await tx.product.findUnique({ where: { id: productId }, select: { type: true } })
  if (!product) throw httpError(404, `No existe el producto ${productId}`)
  if (product.type === 'MIX') {
    throw httpError(400, 'Un mix no tiene stock propio: se descuenta de sus ingredientes')
  }

  const current = await tx.stockMovement.aggregate({ where: { productId }, _sum: { quantity: true } })
  const difference = quantity - Number(current._sum.quantity?.toString() ?? 0)
  if (difference === 0) return false

  await tx.stockMovement.create({
    data: { productId, type: 'ADJUSTMENT', quantity: difference, note: 'Ajuste manual' },
  })
  return true
}

export default async function stockRoutes(app: FastifyInstance) {
  /**
   * Stock de cada producto, agrupado por categoría. Se muestran todos, también los que están en 0.
   * Los mixes no aparecen: se preparan en el momento y descuentan de sus ingredientes.
   */
  app.get('/api/stock', async (): Promise<StockDto> => {
    const [categories, totals] = await Promise.all([
      prisma.category.findMany({
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: {
          products: {
            where: { active: true, isCustom: false, type: 'SIMPLE' },
            orderBy: { name: 'asc' },
            select: { id: true, name: true, measure: true },
          },
        },
      }),
      // El stock es la suma de los movimientos de cada producto.
      prisma.stockMovement.groupBy({ by: ['productId'], _sum: { quantity: true } }),
    ])

    const stockById = new Map(totals.map((row) => [row.productId, Number(row._sum.quantity?.toString() ?? 0)]))

    return {
      categories: categories
        .filter((category) => category.products.length > 0)
        .map((category) => ({
          id: category.id,
          name: category.name,
          products: category.products.map((product) => ({
            id: product.id,
            name: product.name,
            measure: product.measure,
            quantity: Math.max(0, stockById.get(product.id) ?? 0),
          })),
        })),
    }
  })

  /** Cambia el stock de UN producto al valor indicado. */
  app.patch<{ Params: { id: number }; Body: UpdateStockDto }>(
    '/api/stock/:id',
    {
      schema: {
        params: idParamsSchema,
        body: {
          type: 'object',
          required: ['quantity'],
          additionalProperties: false,
          properties: { quantity: quantitySchema },
        },
      },
    },
    async (request): Promise<StockUpdateResultDto> => {
      const changed = await prisma.$transaction((tx) => setStock(tx, request.params.id, request.body.quantity))
      return { updated: changed ? 1 : 0 }
    },
  )
  /**
   * Cambio masivo: recibe solo los productos que cambiaron y los guarda en una sola
   * transacción (se guardan todos o ninguno).
   */
  app.patch<{ Body: UpdateStocksDto }>(
    '/api/stock',
    {
      schema: {
        body: {
          type: 'object',
          required: ['items'],
          additionalProperties: false,
          properties: {
            items: { type: 'array', minItems: 1, maxItems: 1000, items: stockChangeSchema },
          },
        },
      },
    },
    async (request): Promise<StockUpdateResultDto> => {
      const { items } = request.body
      if (new Set(items.map((item) => item.id)).size !== items.length) {
        throw httpError(400, 'Hay productos repetidos en la lista')
      }
      const updated = await prisma.$transaction(async (tx) => {
        let count = 0
        // Uno por uno: dentro de una transacción interactiva las consultas no pueden ir en paralelo.
        for (const { id, quantity } of items) {
          if (await setStock(tx, id, quantity)) count++
        }
        return count
      })
      return { updated }
    },
  )
}

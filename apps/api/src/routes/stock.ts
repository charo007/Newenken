import type { FastifyInstance } from 'fastify'
import { prisma } from '../lib/prisma.js'
import type { StockDto } from '../dto/stock.dto.js'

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
}

import Fastify from 'fastify'
import cors from '@fastify/cors'
import { prisma } from './lib/prisma.js'
import catalogRoutes from './routes/catalog.js'
import productRoutes from './routes/products.js'
import stockRoutes from './routes/stock.js'
import type { HealthDto } from './dto/health.dto.js'

export async function buildApp() {
  const app = Fastify({ logger: true })
  await app.register(cors, { origin: true })

  /** Estado de la API y de la conexión con la base de datos. */
  app.get('/api/health', async (_request, reply): Promise<HealthDto> => {
    const time = new Date().toISOString()
    try {
      await prisma.$queryRaw`SELECT 1`
      return { status: 'ok', db: 'up', time }
    } catch (error) {
      app.log.error(error)
      const body: HealthDto = { status: 'degraded', db: 'down', time }
      return reply.code(503).send(body)
    }
  })

  await app.register(catalogRoutes)
  await app.register(productRoutes)
  await app.register(stockRoutes)

  app.addHook('onClose', async () => {
    await prisma.$disconnect()
  })

  return app
}

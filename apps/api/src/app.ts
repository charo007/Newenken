import Fastify from 'fastify'
import cors from '@fastify/cors'
import { prisma } from './lib/prisma.js'
import catalogRoutes from './routes/catalog.js'

export async function buildApp() {
  const app = Fastify({ logger: true })
  await app.register(cors, { origin: true })

  /** Estado de la API y de la conexión con la base de datos. */
  app.get('/api/health', async (_request, reply) => {
    const time = new Date().toISOString()
    try {
      await prisma.$queryRaw`SELECT 1`
      return { status: 'ok', db: 'up', time }
    } catch (error) {
      app.log.error(error)
      return reply.code(503).send({ status: 'degraded', db: 'down', time })
    }
  })

  await app.register(catalogRoutes)

  app.addHook('onClose', async () => {
    await prisma.$disconnect()
  })

  return app
}

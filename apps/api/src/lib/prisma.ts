import 'dotenv/config'
import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { PrismaClient } from '../../generated/prisma/client.js'

/**
 * Cliente de Prisma compartido por toda la API.
 * Cada PrismaClient abre su propio pool de conexiones, así que se crea una sola vez.
 *
 * La conexión se arma con las variables DATABASE_* de apps/api/.env
 * (o las que le pase Docker Compose al contenedor).
 */
const adapter = new PrismaMariaDb({
  host: process.env.DATABASE_HOST ?? '127.0.0.1',
  port: Number(process.env.DATABASE_PORT ?? 3306),
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  connectionLimit: 5,
  // MySQL 8 usa caching_sha2_password: sin TLS, el driver necesita este permiso
  // para pedirle la clave pública al servidor. Es seguro en una red local.
  allowPublicKeyRetrieval: true,
})

export const prisma = new PrismaClient({ adapter })

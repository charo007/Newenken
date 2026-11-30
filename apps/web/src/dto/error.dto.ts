/** Forma de los errores que devuelve Fastify (400, 404, 503...). */
export interface ApiErrorDto {
  statusCode: number
  error: string
  message: string
  code?: string
}

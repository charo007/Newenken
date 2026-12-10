// Ayudas compartidas por las rutas: errores con código HTTP y esquemas de validación comunes.

/** Error con código HTTP: Fastify lo devuelve con ese código y el mensaje en `message`. */
export function httpError(statusCode: number, message: string) {
  return Object.assign(new Error(message), { statusCode })
}

/** `:id` de la URL: entero positivo. */
export const idParamsSchema = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'integer', minimum: 1 } },
} as const

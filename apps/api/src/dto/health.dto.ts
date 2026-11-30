/** Respuesta de GET /api/health. */
export interface HealthDto {
  status: 'ok' | 'degraded'
  db: 'up' | 'down'
  /** Fecha y hora del chequeo, en formato ISO. */
  time: string
}

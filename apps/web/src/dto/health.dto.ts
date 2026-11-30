// Copia de apps/api/src/dto/health.dto.ts: si cambia uno, cambia el otro.

/** Respuesta de GET /api/health. */
export interface HealthDto {
  status: 'ok' | 'degraded'
  db: 'up' | 'down'
  /** Fecha y hora del chequeo, en formato ISO. */
  time: string
}

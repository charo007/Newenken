import { useEffect, useState } from 'react'
import { fetchHealth } from '../api'

export type HealthState = 'checking' | 'ok' | 'db-down' | 'api-down'

export function useHealth(): HealthState {
  const [state, setState] = useState<HealthState>('checking')

  useEffect(() => {
    let cancelled = false
    fetchHealth()
      .then(() => !cancelled && setState('ok'))
      .catch(() => {
        // Si la API responde pero la base no, /api/health devuelve 503 con JSON.
        fetch('/api/health')
          .then((r) => !cancelled && setState(r.status === 503 ? 'db-down' : 'api-down'))
          .catch(() => !cancelled && setState('api-down'))
      })
    return () => {
      cancelled = true
    }
  }, [])

  return state
}

import { useCallback, useEffect, useState } from 'react'
import { fetchCatalog } from './api'
import type { CatalogDto } from './dto/catalog.dto'

export function useCatalog() {
  const [catalog, setCatalog] = useState<CatalogDto | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Cada vez que cambia `version`, el efecto vuelve a pedir el catálogo.
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetchCatalog()
      .then((data) => {
        if (cancelled) return
        setCatalog(data)
        setError(null)
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Error desconocido')
      })
    return () => {
      cancelled = true
    }
  }, [version])

  /** Vuelve a pedir el catálogo (por ejemplo, después de guardar un precio). Mientras tanto se sigue viendo el anterior. */
  const reload = useCallback(() => setVersion((v) => v + 1), [])

  return { catalog, error, loading: catalog === null && error === null, reload }
}

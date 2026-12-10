import { useCallback, useEffect, useState } from 'react'

/** Pide un dato a la API al montar y cada vez que se llama a `reload`. */
export function useResource<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Cada vez que cambia `version`, el efecto vuelve a pedir el dato.
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetcher()
      .then((result) => {
        if (cancelled) return
        setData(result)
        setError(null)
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Error desconocido')
      })
    return () => {
      cancelled = true
    }
  }, [fetcher, version])

  /** Vuelve a pedir el dato (por ejemplo, después de guardar). Mientras tanto se sigue viendo el anterior. */
  const reload = useCallback(() => setVersion((v) => v + 1), [])

  return { data, error, loading: data === null && error === null, reload }
}

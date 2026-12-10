import { useCallback, useMemo, useState } from 'react'
import { normalize } from '../format'

// Un color por categoría: los pasteles de la marca (ver index.css y newenken-identidad-visual.md).
// Van siempre con texto verde pino encima.
const CATEGORY_COLORS = [
  'var(--nw-damasco)',
  'var(--nw-pistacho)',
  'var(--nw-almendra)',
  'var(--nw-mani)',
  'var(--nw-pasa)',
  'var(--nw-kraft)',
]

interface CategoryLike<P extends { name: string }> {
  id: number
  products: P[]
}

/**
 * Lo que comparten las páginas con tablas por categoría: el buscador, qué categorías están
 * desplegadas y el color de cada una. Devuelve las categorías ya filtradas por la búsqueda.
 */
export function useCategoryView<P extends { name: string }, C extends CategoryLike<P>>(source: C[] | undefined) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<Set<number>>(() => new Set())
  const searching = query.trim() !== ''

  const categories = useMemo(() => {
    if (!source) return []
    const q = normalize(query.trim())
    return source
      .map((c, index) => ({
        ...c,
        color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
        products: q ? c.products.filter((p) => normalize(p.name).includes(q)) : c.products,
      }))
      .filter((c) => c.products.length > 0)
  }, [source, query])

  const toggle = useCallback(
    (id: number) =>
      setOpen((prev) => {
        const next = new Set(prev)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
      }),
    [],
  )
  const expandAll = () => setOpen(new Set(source?.map((c) => c.id)))
  const collapseAll = () => setOpen(new Set())
  /** Despliega estas categorías y deja las demás como estaban. */
  const expand = useCallback((ids: number[]) => setOpen((prev) => new Set([...prev, ...ids])), [])
  /** Mientras se busca, todo queda desplegado. */
  const isOpen = (id: number) => searching || open.has(id)

  return { query, setQuery, searching, categories, isOpen, toggle, expandAll, collapseAll, expand }
}

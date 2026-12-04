import type { ReactNode } from 'react'

interface CategoryToolbarProps {
  query: string
  onQueryChange: (value: string) => void
  onExpandAll: () => void
  onCollapseAll: () => void
  /** Botones propios de cada página, a la derecha de Desplegar / Plegar. */
  children?: ReactNode
}

/** Buscador y botones Desplegar todo / Plegar todo, arriba de las tablas por categoría. */
export function CategoryToolbar({ query, onQueryChange, onExpandAll, onCollapseAll, children }: CategoryToolbarProps) {
  return (
    <div className="toolbar">
      <input
        type="search"
        placeholder="Buscar producto…"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        aria-label="Buscar producto"
      />
      <div className="toolbar-actions">
        <button type="button" className="btn" onClick={onExpandAll}>
          Desplegar todo
        </button>
        <button type="button" className="btn" onClick={onCollapseAll}>
          Plegar todo
        </button>
        {children}
      </div>
    </div>
  )
}

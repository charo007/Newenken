import type { CSSProperties, ReactNode } from 'react'

interface CategorySectionProps {
  /** Posición en la lista: cada categoría aparece un poco después que la anterior (cascada). */
  index: number
  name: string
  color: string
  count: number
  open: boolean
  onToggle: () => void
  /** Deshabilita el plegado (por ejemplo, mientras se busca: todo queda desplegado). */
  toggleDisabled?: boolean
  /** La tabla de la categoría. */
  children: ReactNode
}

/** Categoría plegable: encabezado con su color y contador, y la tabla que se despliega con animación. */
export function CategorySection({ index, name, color, count, open, onToggle, toggleDisabled, children }: CategorySectionProps) {
  return (
    <div className={`category${open ? ' open' : ''}`} style={{ '--cat': color, '--i': index } as CSSProperties}>
      <h2>
        <button
          type="button"
          className="category-toggle"
          aria-expanded={open}
          onClick={onToggle}
          disabled={toggleDisabled}
        >
          <span className="arrow" aria-hidden="true">
            ▸
          </span>
          {name}
          <span className="count">{count}</span>
        </button>
      </h2>
      <div className="collapse" inert={!open}>
        <div className="collapse-inner">
          <div className="table-wrap">{children}</div>
        </div>
      </div>
    </div>
  )
}

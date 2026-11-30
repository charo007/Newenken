import { useMemo, useState, type CSSProperties } from 'react'
import type { CatalogProduct } from '../api'
import { formatMoney, normalize } from '../format'
import { useCatalog } from '../useCatalog'

// Un color por categoría (pastel, para que el texto negro se lea bien).
const CATEGORY_COLORS = [
  '#f4c27a',
  '#a8d5a2',
  '#9cc9e8',
  '#f2a6a0',
  '#c9b3e6',
  '#f7e08a',
  '#9fdccf',
  '#e8b8d4',
]

function ProductRow({ product }: { product: CatalogProduct }) {
  const p = product.prices
  const noPrice = product.cost === null || p === null
  return (
    <tr>
      <td className="name">
        {product.name}
        {product.type === 'MIX' && <span className="badge">Mix</span>}
        {product.hasCustomMargins && <span className="badge alt">Margen propio</span>}
        {product.type === 'MIX' && product.ingredients.length > 0 && (
          <div className="ingredients">{product.ingredients.map((i) => i.name).join(' · ')}</div>
        )}
      </td>
      <td className="num">{formatMoney(product.cost)}</td>
      {noPrice ? (
        <td className="num muted" colSpan={product.measure === 'UNIT' ? 1 : 3}>
          Sin precio
        </td>
      ) : product.measure === 'UNIT' ? (
        <td className="num strong">{formatMoney(p.unit)}</td>
      ) : (
        <>
          <td className="num strong">{formatMoney(p.kilo)}</td>
          <td className="num strong">{formatMoney(p.half)}</td>
          <td className="num strong">{formatMoney(p.quarter)}</td>
        </>
      )}
    </tr>
  )
}

export function ProductsPage() {
  const { catalog, error, loading } = useCatalog()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<Set<number>>(() => new Set())
  const searching = query.trim() !== ''

  const categories = useMemo(() => {
    if (!catalog) return []
    const q = normalize(query.trim())
    return catalog.categories
      .map((c, index) => ({
        ...c,
        color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
        products: q ? c.products.filter((p) => normalize(p.name).includes(q)) : c.products,
      }))
      .filter((c) => c.products.length > 0)
  }, [catalog, query])

  const toggle = (id: number) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const expandAll = () => setOpen(new Set(catalog?.categories.map((c) => c.id)))
  const collapseAll = () => setOpen(new Set())

  if (loading) return <p className="state">Cargando productos…</p>
  if (error) {
    return (
      <div className="state error">
        <strong>No se pudo cargar el catálogo.</strong>
        <p>{error}</p>
        <p className="muted">
          ¿Está levantada la API (<code>npm run dev:api</code>) y cargados los datos (
          <code>npm run db:seed</code>)?
        </p>
      </div>
    )
  }

  return (
    <section>
      <div className="toolbar">
        <input
          type="search"
          placeholder="Buscar producto…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Buscar producto"
        />
        <div className="toolbar-actions">
          <button type="button" className="btn" onClick={expandAll}>
            Desplegar todo
          </button>
          <button type="button" className="btn" onClick={collapseAll}>
            Plegar todo
          </button>
          <span className="muted">Bolsa: {formatMoney(catalog?.bagCost)}</span>
        </div>
      </div>

      {categories.length === 0 && <p className="state">No hay productos que coincidan.</p>}

      {categories.map((c) => {
        const isOpen = searching || open.has(c.id)
        return (
          <div
            className={`category${isOpen ? ' open' : ''}`}
            key={c.id}
            style={{ '--cat': c.color } as CSSProperties}
          >
            <h2>
              <button
                type="button"
                className="category-toggle"
                aria-expanded={isOpen}
                onClick={() => toggle(c.id)}
                disabled={searching}
              >
                <span className="arrow" aria-hidden="true">
                  ▸
                </span>
                {c.name}
                <span className="count">{c.products.length}</span>
              </button>
            </h2>
            <div className="collapse" inert={!isOpen}>
              <div className="collapse-inner">
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th className="num">Precio de lista</th>
                        <th className="num">Kilo</th>
                        <th className="num">Medio</th>
                        <th className="num">Cuarto</th>
                      </tr>
                    </thead>
                    <tbody>
                      {c.products.map((p) => (
                        <ProductRow key={p.id} product={p} />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </section>
  )
}

import type { StockProductDto } from '../dto/stock.dto'
import { formatQuantity } from '../format'
import { useCategoryView } from '../useCategoryView'
import { useStock } from '../useStock'
import { CategorySection } from '../components/CategorySection'
import { CategoryToolbar } from '../components/CategoryToolbar'

function StockRow({ product }: { product: StockProductDto }) {
  const empty = product.quantity === 0
  return (
    <tr>
      <td className="name">{product.name}</td>
      <td className={`num${empty ? ' out-of-stock' : ''}`} title={empty ? 'Sin stock' : undefined}>
        {formatQuantity(product.quantity, product.measure)}
      </td>
      <td className="num muted">–</td>
    </tr>
  )
}

export function StockPage() {
  const { stock, error, loading } = useStock()
  const view = useCategoryView(stock?.categories)
  const { categories } = view

  if (loading) return <p className="state">Cargando stock…</p>
  if (error && !stock) {
    return (
      <div className="state error">
        <strong>No se pudo cargar el stock.</strong>
        <p>{error}</p>
      </div>
    )
  }
  if (!stock) return null

  return (
    <section>
      <CategoryToolbar
        query={view.query}
        onQueryChange={view.setQuery}
        onExpandAll={view.expandAll}
        onCollapseAll={view.collapseAll}
      />

      {error && <p className="state error">No se pudo actualizar el stock: {error}</p>}
      {categories.length === 0 && <p className="state">No hay productos que coincidan.</p>}

      {categories.map((c) => (
        <CategorySection
          key={c.id}
          name={c.name}
          color={c.color}
          count={c.products.length}
          open={view.isOpen(c.id)}
          onToggle={() => view.toggle(c.id)}
          toggleDisabled={view.searching}
        >
          <table className="stock-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th className="num">Stock</th>
                <th className="num">Compra</th>
              </tr>
            </thead>
            <tbody>
              {c.products.map((p) => (
                <StockRow key={p.id} product={p} />
              ))}
            </tbody>
          </table>
        </CategorySection>
      ))}
    </section>
  )
}

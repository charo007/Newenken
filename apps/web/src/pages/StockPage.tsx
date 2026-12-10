import { useMemo } from 'react'
import { updateStocks } from '../api'
import type { StockChangeDto, StockProductDto } from '../dto/stock.dto'
import { evaluateStockDraft } from './stockDraft'
import { useBulkEdit } from '../hooks/useBulkEdit'
import { useCategoryView } from '../hooks/useCategoryView'
import { useStock } from '../hooks/useStock'
import { BulkEditBar } from '../components/BulkEditBar'
import { CategorySection } from '../components/CategorySection'
import { CategoryToolbar } from '../components/CategoryToolbar'
import { Spinner } from '../components/Spinner'
import { BulkStockCell, StockCell } from './StockCell'

interface StockRowProps {
  product: StockProductDto
  bulk: boolean
  leaving: boolean
  draft: string | undefined
  onDraftChange: (id: number, value: string) => void
  onSaved: () => void
}

function StockRow({ product, bulk, leaving, draft, onDraftChange, onSaved }: StockRowProps) {
  return (
    <tr>
      <td className="name">{product.name}</td>
      {bulk ? (
        <BulkStockCell product={product} draft={draft} leaving={leaving} onChange={onDraftChange} />
      ) : (
        <StockCell product={product} onSaved={onSaved} />
      )}
      <td className="num muted">–</td>
    </tr>
  )
}

export function StockPage() {
  const { stock, error, loading, reload } = useStock()
  const view = useCategoryView(stock?.categories)
  const { categories } = view

  const bulkEdit = useBulkEdit()
  const { bulk, leaving, drafts } = bulkEdit

  const productsById = useMemo(
    () => new Map((stock?.categories ?? []).flatMap((c) => c.products).map((p) => [p.id, p] as const)),
    [stock],
  )

  const { changes, invalidCount } = useMemo(() => {
    const changes: StockChangeDto[] = []
    let invalidCount = 0
    for (const [id, draft] of Object.entries(drafts)) {
      const product = productsById.get(Number(id))
      if (!product) continue
      const result = evaluateStockDraft(product, draft)
      if (result.kind === 'invalid') invalidCount++
      else if (result.kind === 'changed') changes.push({ id: product.id, quantity: result.quantity })
    }
    return { changes, invalidCount }
  }, [drafts, productsById])

  const startBulk = () => {
    bulkEdit.start()
    view.expandAll() // acá todos los productos se pueden editar
  }

  const saveAll = () =>
    bulkEdit.save({
      changesCount: changes.length,
      invalidCount,
      invalidMessage: 'Corregí las cantidades marcadas en rojo antes de guardar.',
      send: async () => {
        await updateStocks({ items: changes })
        reload()
      },
    })

  if (loading) return <Spinner label="Cargando stock…" />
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
    <section className={bulkEdit.returning ? 'returning' : undefined}>
      <CategoryToolbar
        query={view.query}
        onQueryChange={view.setQuery}
        onExpandAll={view.expandAll}
        onCollapseAll={view.collapseAll}
      >
        {!bulk && (
          <button type="button" className="btn primary" onClick={startBulk}>
            Editar stock
          </button>
        )}
      </CategoryToolbar>

      {error && <p className="state error">No se pudo actualizar el stock: {error}</p>}
      {categories.length === 0 && <p className="state">No hay productos que coincidan.</p>}

      {categories.map((c, index) => (
        <CategorySection
          key={c.id}
          index={index}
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
                <StockRow
                  key={p.id}
                  product={p}
                  bulk={bulk}
                  leaving={leaving}
                  draft={drafts[p.id]}
                  onDraftChange={bulkEdit.setDraft}
                  onSaved={reload}
                />
              ))}
            </tbody>
          </table>
        </CategorySection>
      ))}

      {bulk && (
        <BulkEditBar
          label="Cambio masivo de stock"
          noun={{ one: 'producto', many: 'productos' }}
          hint="Se guardan solo las cantidades que cambies."
          discardHint="El stock vuelve a como estaba y no se guarda nada."
          changesCount={changes.length}
          invalidCount={invalidCount}
          error={bulkEdit.error}
          saving={bulkEdit.saving}
          leaving={leaving}
          confirmingDiscard={bulkEdit.confirmingDiscard}
          onSave={() => void saveAll()}
          onCancel={() => bulkEdit.cancel(changes.length + invalidCount)}
          onKeepEditing={bulkEdit.keepEditing}
          onDiscard={bulkEdit.discard}
          onAnimationEnd={bulkEdit.onBarAnimationEnd}
        />
      )}
    </section>
  )
}

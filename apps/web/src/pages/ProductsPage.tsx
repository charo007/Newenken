import { useMemo, useState, type AnimationEvent } from 'react'
import { updateProductCost, updateProductCosts } from '../api'
import type { CatalogProductDto, MarginsDto } from '../dto/catalog.dto'
import type { ProductCostChangeDto } from '../dto/product.dto'
import { formatMargin, formatMoney, parseMoneyInput, sanitizeMoneyInput, toMoneyInput } from '../format'
import { useCatalog } from '../hooks/useCatalog'
import { useBulkEdit } from '../hooks/useBulkEdit'
import { useCategoryView } from '../hooks/useCategoryView'
import { MarginEditorRow } from './MarginEditorRow'
import { BulkEditBar } from '../components/BulkEditBar'
import { CategorySection } from '../components/CategorySection'
import { CategoryToolbar } from '../components/CategoryToolbar'
import { Spinner } from '../components/Spinner'
import { NoteField } from '../components/NoteField'
import { SaveCancelButtons } from '../components/SaveCancelButtons'

const MIX_COST_HINT = 'El precio de lista de un mix es el promedio de sus ingredientes: no se edita.'

// Nombre de la animación de salida de App.css. Se usa en onAnimationEnd para saber cuál terminó.
const LEAVE_ANIMATION = 'cost-out'

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : 'No se pudo guardar'
}

/**
 * Qué pasa con lo que se escribió para un producto en el cambio masivo.
 * Es una "unión discriminada": según `kind`, TypeScript sabe si existe `cost` o no.
 */
type DraftResult = { kind: 'unchanged' } | { kind: 'invalid' } | { kind: 'changed'; cost: string }

function evaluateDraft(product: CatalogProductDto, draft: string | undefined): DraftResult {
  if (draft === undefined) return { kind: 'unchanged' }
  if (draft.trim() === '' && product.cost === null) return { kind: 'unchanged' }
  const cost = parseMoneyInput(draft)
  if (cost === null) return { kind: 'invalid' }
  return Number(cost) === product.cost ? { kind: 'unchanged' } : { kind: 'changed', cost }
}

/**
 * Precio de venta. Si esa presentación tiene margen propio, se muestra debajo
 * (aunque coincida con el general: igual queda fijo si el general cambia).
 */
function PriceCell({ price, ownMargin }: { price: number | null; ownMargin: number | null }) {
  return (
    <td className="num strong">
      {formatMoney(price)}
      {ownMargin !== null && (
        <div>
          <span className="own-margin" title="Margen propio de este producto">
            {formatMargin(ownMargin)}
          </span>
        </div>
      )}
    </td>
  )
}

/** Precio de lista del mix: siempre de solo lectura. */
function MixCostCell({ product, bulk, leaving }: { product: CatalogProductDto; bulk: boolean; leaving: boolean }) {
  return (
    <td className="num" title={MIX_COST_HINT}>
      {formatMoney(product.cost)}
      {bulk && <div className={`calc-note bulk-cost${leaving ? ' leaving' : ''}`}>Se calcula</div>}
    </td>
  )
}

/**
 * Precio de lista con edición individual (botón ✎).
 * El estado vive acá adentro: a la página solo le interesa enterarse cuando se guardó.
 */
function CostCell({ product, onSaved }: { product: CatalogProductDto; onSaved: () => void }) {
  // 'leaving' = el input se está yendo con su animación; recién al terminar se vuelve a 'view'.
  const [phase, setPhase] = useState<'view' | 'editing' | 'leaving'>('view')
  // true mientras el precio vuelve a aparecer con su animación, después de cerrar el input.
  const [appear, setAppear] = useState(false)
  const [value, setValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const startEditing = () => {
    setValue(toMoneyInput(product.cost))
    setError(null)
    setPhase('editing')
  }

  /** Cierra el input con animación (no lo saca de golpe). */
  const close = () => setPhase('leaving')

  /** Cuando termina la animación de salida, recién ahí se cambia el input por el precio. */
  const onFormAnimationEnd = (e: AnimationEvent<HTMLFormElement>) => {
    if (e.animationName !== LEAVE_ANIMATION) return
    setPhase('view')
    setAppear(true)
  }

  if (phase === 'view') {
    return (
      <td className="num cost-cell">
        <span className={`cost-view${appear ? ' appear' : ''}`} onAnimationEnd={() => setAppear(false)}>
          {formatMoney(product.cost)}
          <button
            type="button"
            className="icon-btn"
            onClick={startEditing}
            aria-label={`Editar precio de lista de ${product.name}`}
            title="Editar precio de lista"
          >
            ✎
          </button>
        </span>
      </td>
    )
  }

  async function save() {
    const cost = parseMoneyInput(value)
    if (cost === null) {
      setError('Importe inválido')
      return
    }
    if (Number(cost) === product.cost) {
      close() // no cambió: no hace falta llamar a la API
      return
    }
    setSaving(true)
    setError(null)
    try {
      await updateProductCost(product.id, { cost })
      close()
      onSaved()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  // Igual que en el modo masivo: si lo escrito es un importe válido y distinto del actual, se muestra el anterior.
  const typed = parseMoneyInput(value)
  const changed = typed !== null && Number(typed) !== product.cost

  return (
    <td className="num cost-cell editing">
      <form
        className={`cost-edit${phase === 'leaving' ? ' leaving' : ''}`}
        onAnimationEnd={onFormAnimationEnd}
        onSubmit={(e) => {
          e.preventDefault() // sin esto, el navegador recargaría la página
          void save()
        }}
      >
        <NoteField
          note={
            error ? (
              <span className="field-error">{error}</span>
            ) : (
              changed &&
              product.cost !== null && <span className="calc-note">Antes: {formatMoney(product.cost)}</span>
            )
          }
        >
          <input
            className={`cost-input${error ? ' invalid' : ''}`}
            autoFocus
            inputMode="decimal"
            value={value}
            disabled={saving || phase === 'leaving'}
            onChange={(e) => setValue(sanitizeMoneyInput(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === 'Escape') close()
            }}
            aria-label={`Nuevo precio de lista de ${product.name}`}
          />
        </NoteField>
        <SaveCancelButtons saving={saving} disabled={phase === 'leaving'} onCancel={close} />
      </form>
    </td>
  )
}

/** Precio de lista en el cambio masivo: un input cuyo valor guarda la página. */
function BulkCostCell({
  product,
  draft,
  leaving,
  onChange,
}: {
  product: CatalogProductDto
  draft: string | undefined
  leaving: boolean
  onChange: (id: number, value: string) => void
}) {
  const result = evaluateDraft(product, draft)
  const stateClass = result.kind === 'unchanged' ? '' : ` ${result.kind}`
  const showBefore = result.kind === 'changed' && product.cost !== null
  // Igual que en Stock: solo la fila que muestra "Antes" se agranda para que entre la nota.
  return (
    <td className={`num cost-cell${showBefore ? ' editing' : ''}`}>
      <div className={`bulk-cost${leaving ? ' leaving' : ''}`}>
        <NoteField note={showBefore && <span className="calc-note">Antes: {formatMoney(product.cost)}</span>}>
          <input
            className={`cost-input${stateClass}`}
            inputMode="decimal"
            value={draft ?? toMoneyInput(product.cost)}
            disabled={leaving}
            onChange={(e) => onChange(product.id, sanitizeMoneyInput(e.target.value))}
            aria-label={`Precio de lista de ${product.name}`}
            aria-invalid={result.kind === 'invalid'}
          />
        </NoteField>
      </div>
    </td>
  )
}

/** Estado del editor de márgenes de una fila. */
type MarginsState = 'closed' | 'open' | 'leaving'

interface ProductRowProps {
  product: CatalogProductDto
  general: MarginsDto
  bulk: boolean
  leaving: boolean
  draft: string | undefined
  onDraftChange: (id: number, value: string) => void
  onSaved: () => void
  margins: MarginsState
  onToggleMargins: (id: number) => void
  onCloseMargins: () => void
  onMarginsLeft: (id: number) => void
}

function ProductRow({
  product,
  general,
  bulk,
  leaving,
  draft,
  onDraftChange,
  onSaved,
  margins,
  onToggleMargins,
  onCloseMargins,
  onMarginsLeft,
}: ProductRowProps) {
  const p = product.prices
  const own = product.ownMargins
  const isMix = product.type === 'MIX'

  let costCell
  if (isMix) costCell = <MixCostCell product={product} bulk={bulk} leaving={leaving} />
  else if (bulk) costCell = <BulkCostCell product={product} draft={draft} leaving={leaving} onChange={onDraftChange} />
  else costCell = <CostCell product={product} onSaved={onSaved} />

  // Devuelve dos filas (la del producto y, si está abierto, el editor de márgenes):
  // una tabla no admite un <div> entre filas, así que se agrupan con un fragmento <>…</>.
  return (
    <>
      <tr>
        <td className="name">
          {product.name}
          {isMix && product.ingredients.length > 0 && (
            <div className="ingredients">{product.ingredients.join(' · ')}</div>
          )}
        </td>
        {costCell}
        {product.cost === null || p === null ? (
          <td className="num muted" colSpan={3}>
            Sin precio
          </td>
        ) : product.measure === 'UNIT' ? (
          // Por unidad hay un solo precio (bajo Kilo); las celdas vacías mantienen las columnas en su lugar.
          <>
            <PriceCell price={p.unit} ownMargin={own.unit} />
            <td />
            <td />
          </>
        ) : (
          <>
            <PriceCell price={p.kilo} ownMargin={own.kilo} />
            <PriceCell price={p.half} ownMargin={own.half} />
            <PriceCell price={p.quarter} ownMargin={own.quarter} />
          </>
        )}
        <td className="actions">
          {!bulk && (
            <button
              type="button"
              className={`icon-btn margin-btn${margins !== 'closed' ? ' active' : ''}`}
              onClick={() => onToggleMargins(product.id)}
              aria-expanded={margins === 'open'}
              aria-label={`Editar margen de ${product.name}`}
              title="Editar margen"
            >
              %
            </button>
          )}
        </td>
      </tr>
      {margins !== 'closed' && (
        <MarginEditorRow
          product={product}
          general={general}
          leaving={margins === 'leaving'}
          onClose={onCloseMargins}
          onLeft={() => onMarginsLeft(product.id)}
          onSaved={onSaved}
        />
      )}
    </>
  )
}

export function ProductsPage() {
  const { catalog, error, loading, reload } = useCatalog()
  const view = useCategoryView(catalog?.categories)
  const { categories } = view

  // Cambio masivo. El estado vive en la página porque "Guardar cambios" necesita ver todas las celdas.
  const bulkEdit = useBulkEdit()
  const { bulk, leaving, drafts } = bulkEdit
  const [marginsEditor, setMarginsEditor] = useState<{ id: number; leaving: boolean } | null>(null)

  const productsById = useMemo(
    () => new Map((catalog?.categories ?? []).flatMap((c) => c.products).map((p) => [p.id, p] as const)),
    [catalog],
  )

  // Cambios listos para mandar y cantidad de inputs inválidos. Se recalcula solo si cambian drafts o el catálogo.
  const { changes, invalidCount } = useMemo(() => {
    const changes: ProductCostChangeDto[] = []
    let invalidCount = 0
    for (const [id, draft] of Object.entries(drafts)) {
      const product = productsById.get(Number(id))
      if (!product || product.type === 'MIX') continue
      const result = evaluateDraft(product, draft)
      if (result.kind === 'invalid') invalidCount++
      else if (result.kind === 'changed') changes.push({ id: product.id, cost: result.cost })
    }
    return { changes, invalidCount }
  }, [drafts, productsById])

  /** El mismo botón abre y cierra. Si había otro editor abierto, se reemplaza. */
  const toggleMargins = (id: number) =>
    setMarginsEditor((prev) => (prev?.id === id ? { id, leaving: true } : { id, leaving: false }))
  const closeMargins = () => setMarginsEditor((prev) => prev && { ...prev, leaving: true })
  const onMarginsLeft = (id: number) =>
    setMarginsEditor((prev) => (prev?.id === id && prev.leaving ? null : prev))

  const startBulk = () => {
    setMarginsEditor(null)
    bulkEdit.start()
    view.expand(
      (catalog?.categories ?? []).filter((c) => c.products.some((p) => p.type !== 'MIX')).map((c) => c.id),
    )
  }

  const saveAll = () =>
    bulkEdit.save({
      changesCount: changes.length,
      invalidCount,
      invalidMessage: 'Corregí los precios marcados en rojo antes de guardar.',
      send: async () => {
        await updateProductCosts({ items: changes })
        reload()
      },
    })

  if (loading) return <Spinner label="Cargando productos…" />
  if (error && !catalog) {
    return (
      <div className="state error">
        <strong>No se pudo cargar el catálogo.</strong>
        <p>{error}</p>
        <p className="muted">
          ¿Está levantada la API (<code>pnpm run dev:api</code>) y cargados los datos (
          <code>pnpm run db:seed</code>)?
        </p>
      </div>
    )
  }
  if (!catalog) return null // no pasa nunca (lo cubren los casos de arriba), pero así TypeScript sabe que hay catálogo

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
            Editar precios de lista
          </button>
        )}
        <span className="muted">Bolsa: {formatMoney(catalog?.bagCost)}</span>
      </CategoryToolbar>

      {error && catalog && <p className="state error">No se pudo actualizar el catálogo: {error}</p>}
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
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th className="num">Precio de lista</th>
                <th className="num">
                  Kilo <span className="th-margin">{formatMargin(catalog?.margins.kilo)}</span>
                </th>
                <th className="num">
                  Medio <span className="th-margin">{formatMargin(catalog?.margins.half)}</span>
                </th>
                <th className="num">
                  Cuarto <span className="th-margin">{formatMargin(catalog?.margins.quarter)}</span>
                </th>
                <th className="actions">
                  <span className="sr-only">Margen</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {c.products.map((p) => (
                <ProductRow
                  key={p.id}
                  product={p}
                  general={catalog.margins}
                  bulk={bulk}
                  leaving={leaving}
                  draft={drafts[p.id]}
                  onDraftChange={bulkEdit.setDraft}
                  onSaved={reload}
                  margins={
                    marginsEditor?.id === p.id ? (marginsEditor.leaving ? 'leaving' : 'open') : 'closed'
                  }
                  onToggleMargins={toggleMargins}
                  onCloseMargins={closeMargins}
                  onMarginsLeft={onMarginsLeft}
                />
              ))}
            </tbody>
          </table>
        </CategorySection>
      ))}

      {bulk && (
        <BulkEditBar
          label="Cambio masivo de precios de lista"
          noun={{ one: 'precio', many: 'precios' }}
          hint="Se guardan solo los precios que cambies. Los mixes se recalculan solos."
          discardHint="Los precios vuelven a como estaban y no se guarda nada."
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

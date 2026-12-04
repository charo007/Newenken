import { useMemo, useState, type AnimationEvent, type CSSProperties } from 'react'
import { updateProductCost, updateProductCosts } from '../api'
import type { CatalogProductDto, MarginsDto } from '../dto/catalog.dto'
import type { ProductCostChangeDto } from '../dto/product.dto'
import { formatMargin, formatMoney, normalize, parseMoneyInput, toMoneyInput } from '../format'
import { useCatalog } from '../useCatalog'
import { MarginEditorRow } from './MarginEditorRow'
import { SaveCancelButtons } from '../components/SaveCancelButtons'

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

const MIX_COST_HINT = 'El precio de lista de un mix es el promedio de sus ingredientes: no se edita.'

// Nombres de las animaciones de App.css. Se usan en onAnimationEnd para saber cuál terminó.
const LEAVE_ANIMATION = 'cost-out'
const BAR_LEAVE_ANIMATION = 'bulk-bar-out'

/** Cuánto dura la animación de entrada de los textos que vuelven (ver .returning en App.css). */
const RETURN_ANIMATION_MS = 350

/** Fases del cambio masivo: apagado, editando, o animando la salida de los inputs. */
type BulkPhase = 'off' | 'on' | 'leaving'

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : 'No se pudo guardar'
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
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
        {/*
          La nota (precio anterior o error) cuelga debajo del input con position: absolute:
          no ocupa lugar, así que no cambia el alto de la fila ni desalinea el input.
        */}
        <div className="cost-field">
          <input
            className={`cost-input${error ? ' invalid' : ''}`}
            autoFocus
            inputMode="decimal"
            value={value}
            disabled={saving || phase === 'leaving'}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') close()
            }}
            aria-label={`Nuevo precio de lista de ${product.name}`}
          />
          {error ? (
            <div className="field-error">{error}</div>
          ) : (
            changed &&
            product.cost !== null && <div className="calc-note">Antes: {formatMoney(product.cost)}</div>
          )}
        </div>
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
  return (
    <td className="num">
      <div className={`bulk-cost${leaving ? ' leaving' : ''}`}>
        <input
          className={`cost-input${stateClass}`}
          inputMode="decimal"
          value={draft ?? toMoneyInput(product.cost)}
          disabled={leaving}
          onChange={(e) => onChange(product.id, e.target.value)}
          aria-label={`Precio de lista de ${product.name}`}
          aria-invalid={result.kind === 'invalid'}
        />
        {result.kind === 'changed' && product.cost !== null && (
          <div className="calc-note">Antes: {formatMoney(product.cost)}</div>
        )}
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
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<Set<number>>(() => new Set())
  const searching = query.trim() !== ''

  // Cambio masivo. El estado vive en la página porque "Guardar cambios" necesita ver todas las celdas.
  const [bulkPhase, setBulkPhase] = useState<BulkPhase>('off')
  const bulk = bulkPhase !== 'off'
  const leaving = bulkPhase === 'leaving'
  /** true durante la animación con la que vuelven a aparecer los precios al salir del modo masivo. */
  const [returning, setReturning] = useState(false)
  /** Lo que se escribió en cada input, por id de producto. Solo están los que se tocaron. */
  const [drafts, setDrafts] = useState<Record<number, string>>({})
  const [savingAll, setSavingAll] = useState(false)
  /** Editor de márgenes abierto (uno solo a la vez). `leaving` = se está cerrando con animación. */
  const [marginsEditor, setMarginsEditor] = useState<{ id: number; leaving: boolean } | null>(null)
  const [bulkError, setBulkError] = useState<string | null>(null)
  /** true mientras la barra pregunta si se descartan los precios editados. */
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)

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

  const toggle = (id: number) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const expandAll = () => setOpen(new Set(catalog?.categories.map((c) => c.id)))
  const collapseAll = () => setOpen(new Set())

  const setDraft = (id: number, value: string) => {
    // En React no se modifica el estado: se arma un objeto nuevo con el valor cambiado.
    setDrafts((prev) => ({ ...prev, [id]: value }))
    setBulkError(null)
    setConfirmingDiscard(false) // si vuelve a editar, se entiende que sigue editando
  }

  /** El mismo botón abre y cierra. Si había otro editor abierto, se reemplaza. */
  const toggleMargins = (id: number) =>
    setMarginsEditor((prev) => (prev?.id === id ? { id, leaving: true } : { id, leaving: false }))
  const closeMargins = () => setMarginsEditor((prev) => prev && { ...prev, leaving: true })
  /** Terminó la animación de salida: recién ahí se saca la sub-fila. */
  const onMarginsLeft = (id: number) =>
    setMarginsEditor((prev) => (prev?.id === id && prev.leaving ? null : prev))

  const startBulk = () => {
    setMarginsEditor(null)
    setDrafts({})
    setBulkError(null)
    setConfirmingDiscard(false)
    setBulkPhase('on')
    // Se despliegan solo las categorías con algún producto editable: los mixes no se tocan acá.
    // Las demás quedan como estaban.
    const editable = (catalog?.categories ?? [])
      .filter((c) => c.products.some((p) => p.type !== 'MIX'))
      .map((c) => c.id)
    setOpen((prev) => new Set([...prev, ...editable]))
  }

  /** Empieza la salida animada; el cierre real lo hace finishBulk cuando termina la animación de la barra. */
  const closeBulk = () => setBulkPhase('leaving')

  const finishBulk = () => {
    setBulkPhase('off')
    setDrafts({})
    setBulkError(null)
    setReturning(true)
    setTimeout(() => setReturning(false), RETURN_ANIMATION_MS)
  }

  const onBarAnimationEnd = (e: AnimationEvent<HTMLDivElement>) => {
    if (e.animationName === BAR_LEAVE_ANIMATION) finishBulk()
  }

  /** Precios que se tocaron: los cambiados y los que tienen algo inválido escrito. */
  const editedCount = changes.length + invalidCount

  /**
   * Cancelar: si no se editó nada, se cierra directo. Si hay precios editados, la barra
   * pregunta ahí mismo (con botones "Seguir editando" / "Descartar", sin el cuadro del
   * navegador, cuyos "Cancelar / Aceptar" se prestaban a confusión).
   */
  const cancelBulk = () => {
    if (editedCount > 0) setConfirmingDiscard(true)
    else closeBulk()
  }

  const discardBulk = () => {
    setConfirmingDiscard(false)
    closeBulk()
  }

  async function saveAll() {
    if (invalidCount > 0) {
      setBulkError('Corregí los precios marcados en rojo antes de guardar.')
      return
    }
    if (changes.length === 0) {
      closeBulk()
      return
    }
    setSavingAll(true)
    setBulkError(null)
    try {
      await updateProductCosts({ items: changes })
      closeBulk()
      reload()
    } catch (e) {
      setBulkError(errorMessage(e))
    } finally {
      setSavingAll(false)
    }
  }

  if (loading) return <p className="state">Cargando productos…</p>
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
    <section className={returning ? 'returning' : undefined}>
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
          {!bulk && (
            <button type="button" className="btn primary" onClick={startBulk}>
              Editar precios de lista
            </button>
          )}
          <span className="muted">Bolsa: {formatMoney(catalog?.bagCost)}</span>
        </div>
      </div>

      {error && catalog && <p className="state error">No se pudo actualizar el catálogo: {error}</p>}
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
                          onDraftChange={setDraft}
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
                </div>
              </div>
            </div>
          </div>
        )
      })}

      {bulk && (
        <div
          className={`bulk-bar${leaving ? ' leaving' : ''}`}
          role="region"
          aria-label="Cambio masivo de precios de lista"
          onAnimationEnd={onBarAnimationEnd}
        >
          {confirmingDiscard ? (
            <>
              <div className="bulk-status" role="alert">
                <strong>¿Descartar {plural(editedCount, 'precio editado', 'precios editados')}?</strong>
                <div className="muted">Los precios vuelven a como estaban y no se guarda nada.</div>
              </div>
              <SaveCancelButtons
                className="bulk-actions"
                saving={false}
                disabled={leaving}
                onCancel={() => setConfirmingDiscard(false)}
                onSave={discardBulk}
                saveLabel="Descartar"
                cancelLabel="Seguir editando"
                tone="danger"
                reverse
              />
            </>
          ) : (
            <>
              <div className="bulk-status">
                <strong>
                  {changes.length === 0
                    ? 'Sin cambios todavía'
                    : plural(changes.length, 'precio modificado', 'precios modificados')}
                </strong>
                {invalidCount > 0 && (
                  <span className="field-error"> · {plural(invalidCount, 'inválido', 'inválidos')}</span>
                )}
                <div className="muted">Se guardan solo los precios que cambies. Los mixes se recalculan solos.</div>
                {bulkError && <div className="field-error">{bulkError}</div>}
              </div>
              <SaveCancelButtons
                className="bulk-actions"
                saving={savingAll}
                disabled={leaving}
                saveDisabled={changes.length === 0}
                onCancel={cancelBulk}
                onSave={() => void saveAll()}
                saveLabel="Guardar cambios"
              />
            </>
          )}
        </div>
      )}
    </section>
  )
}

import { useState, type AnimationEvent } from 'react'
import { updateStock } from '../api'
import type { StockProductDto } from '../dto/stock.dto'
import { formatQuantity, parseQuantityInput, toQuantityInput } from '../format'
import { STOCK_STEP, evaluateStockDraft } from './stockDraft'
import { QuantityStepper } from '../components/QuantityStepper'
import { SaveCancelButtons } from '../components/SaveCancelButtons'

// Misma animación de salida que la edición del precio de lista (ver App.css).
const LEAVE_ANIMATION = 'cost-out'

/**
 * Stock de un producto con edición individual (botón ✎): input con − y + y Guardar / Cancelar.
 * Igual que el precio de lista en Productos: el estado vive acá adentro y la página solo se entera al guardar.
 */
export function StockCell({ product, onSaved }: { product: StockProductDto; onSaved: () => void }) {
  // 'leaving' = el editor se está yendo con su animación; recién al terminar se vuelve a 'view'.
  const [phase, setPhase] = useState<'view' | 'editing' | 'leaving'>('view')
  // true mientras la cantidad vuelve a aparecer con su animación, después de cerrar el editor.
  const [appear, setAppear] = useState(false)
  const [value, setValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const empty = product.quantity === 0

  const startEditing = () => {
    setValue(toQuantityInput(product.quantity, product.measure))
    setError(null)
    setPhase('editing')
  }

  /** Cierra el editor con animación (no lo saca de golpe). */
  const close = () => setPhase('leaving')

  const onFormAnimationEnd = (e: AnimationEvent<HTMLFormElement>) => {
    if (e.animationName !== LEAVE_ANIMATION) return
    setPhase('view')
    setAppear(true)
  }

  if (phase === 'view') {
    return (
      <td className={`num cost-cell${empty ? ' out-of-stock' : ''}`} title={empty ? 'Sin stock' : undefined}>
        <span className={`cost-view${appear ? ' appear' : ''}`} onAnimationEnd={() => setAppear(false)}>
          {formatQuantity(product.quantity, product.measure)}
          <button
            type="button"
            className="icon-btn"
            onClick={startEditing}
            aria-label={`Editar stock de ${product.name}`}
            title="Editar stock"
          >
            ✎
          </button>
        </span>
      </td>
    )
  }

  const typed = parseQuantityInput(value, product.measure)
  const changed = typed !== null && typed !== product.quantity

  async function save() {
    if (typed === null) {
      setError(product.measure === 'WEIGHT' ? 'Cantidad inválida (en kilos, ej. 1,25)' : 'Cantidad inválida')
      return
    }
    if (!changed) {
      close() // no cambió: no hace falta llamar a la API
      return
    }
    setSaving(true)
    setError(null)
    try {
      await updateStock(product.id, { quantity: typed })
      close()
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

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
        {/* La nota (cantidad anterior o error) va centrada debajo del input y no mueve la fila. */}
        <QuantityStepper
          value={value}
          onChange={(next) => {
            setValue(next)
            setError(null)
          }}
          measure={product.measure}
          step={STOCK_STEP[product.measure]}
          label={`Stock de ${product.name}`}
          disabled={saving || phase === 'leaving'}
          autoFocus
          inputClassName={error ? 'invalid' : changed ? 'changed' : undefined}
          onKeyDown={(e) => {
            if (e.key === 'Escape') close()
          }}
          note={
            error ? (
              <span className="field-error">{error}</span>
            ) : (
              changed && <span className="calc-note">Antes: {formatQuantity(product.quantity, product.measure)}</span>
            )
          }
        />
        <SaveCancelButtons saving={saving} disabled={phase === 'leaving'} onCancel={close} />
      </form>
    </td>
  )
}

/** Stock en el cambio masivo: un input con − y + cuyo valor guarda la página. */
export function BulkStockCell({
  product,
  draft,
  leaving,
  onChange,
}: {
  product: StockProductDto
  draft: string | undefined
  leaving: boolean
  onChange: (id: number, value: string) => void
}) {
  const result = evaluateStockDraft(product, draft)
  // Solo la fila que muestra "Antes" se agranda (con la transición de cost-cell) para que entre la nota.
  return (
    <td className={`num cost-cell${result.kind === 'changed' ? ' editing' : ''}`}>
      <div className={`bulk-cost${leaving ? ' leaving' : ''}`}>
        <QuantityStepper
          value={draft ?? toQuantityInput(product.quantity, product.measure)}
          onChange={(next) => onChange(product.id, next)}
          measure={product.measure}
          step={STOCK_STEP[product.measure]}
          label={`Stock de ${product.name}`}
          disabled={leaving}
          inputClassName={result.kind === 'unchanged' ? undefined : result.kind}
          note={
            result.kind === 'changed' && (
              <span className="calc-note">Antes: {formatQuantity(product.quantity, product.measure)}</span>
            )
          }
        />
      </div>
    </td>
  )
}

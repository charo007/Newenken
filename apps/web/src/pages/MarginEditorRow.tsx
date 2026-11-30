import { useState, type AnimationEvent, type KeyboardEvent, type ReactNode } from 'react'
import { updateProductMargins } from '../api'
import type { CatalogProductDto, MarginsDto } from '../dto/catalog.dto'
import type { PricePreviewQueryDto, UpdateProductMarginsDto } from '../dto/product.dto'
import { formatMoney, parsePercentInput, toPercentInput, type PercentInput } from '../format'
import { usePricePreview } from '../usePricePreview'
import { StableLabel } from '../components/StableLabel'

type MarginKey = 'kilo' | 'half' | 'quarter' | 'unit'

const LABELS: Record<MarginKey, string> = { kilo: 'kilo', half: 'medio', quarter: 'cuarto', unit: 'unidad' }

/** Nombre de la animación de salida de App.css (se espera con onAnimationEnd antes de sacar la fila). */
const LEAVE_ANIMATION = 'margins-out'

/** Qué se muestra debajo de cada input. */
interface PreviewLine {
  text: string
  tone: 'muted' | 'new' | 'error'
}

interface MarginEditorRowProps {
  product: CatalogProductDto
  /** Márgenes generales: se muestran como placeholder (input vacío = margen general). */
  general: MarginsDto
  /** true mientras la fila se va con su animación. */
  leaving: boolean
  /** Pide cerrar la fila (arranca la animación de salida). */
  onClose: () => void
  /** Avisa que terminó la animación de salida: recién ahí se saca la fila. */
  onLeft: () => void
  /** Avisa que se guardó, para recargar el catálogo. */
  onSaved: () => void
}

/**
 * Sub-fila para editar los márgenes propios de un producto, con vista previa del precio.
 * Cada input queda debajo de su columna (kilo, medio, cuarto; o unidad).
 */
export function MarginEditorRow({ product, general, leaving, onClose, onLeft, onSaved }: MarginEditorRowProps) {
  const keys: MarginKey[] = product.measure === 'UNIT' ? ['unit'] : ['kilo', 'half', 'quarter']

  // Lo que hay escrito en cada input. Se precarga con los márgenes propios; vacío = general.
  const [texts, setTexts] = useState<Record<MarginKey, string>>(() => ({
    kilo: toPercentInput(product.ownMargins.kilo),
    half: toPercentInput(product.ownMargins.half),
    quarter: toPercentInput(product.ownMargins.quarter),
    unit: toPercentInput(product.ownMargins.unit),
  }))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Todo lo que sigue son valores derivados de `texts`: se recalculan en cada render.
  const parsed: Record<MarginKey, PercentInput> = {
    kilo: parsePercentInput(texts.kilo),
    half: parsePercentInput(texts.half),
    quarter: parsePercentInput(texts.quarter),
    unit: parsePercentInput(texts.unit),
  }
  const hasInvalid = keys.some((key) => parsed[key].kind === 'invalid')

  // Lo que se mandaría al guardar: los cuatro márgenes, null = general.
  const body: UpdateProductMarginsDto = { kilo: null, half: null, quarter: null, unit: null }
  // Lo que se pide para la vista previa: solo los márgenes propios.
  const query: PricePreviewQueryDto = {}
  for (const key of keys) {
    const value = parsed[key]
    if (value.kind === 'own') {
      body[key] = value.value
      query[key] = value.value
    }
  }
  const changed = keys.some((key) => (body[key] === null ? null : Number(body[key])) !== product.ownMargins[key])

  const { preview, upToDate } = usePricePreview(product.id, hasInvalid ? null : query)

  function previewLine(key: MarginKey): PreviewLine {
    if (parsed[key].kind === 'invalid') return { text: 'Porcentaje inválido', tone: 'error' }
    if (!preview) return { text: 'Calculando…', tone: 'muted' }
    const next = preview.prices?.[key] ?? null
    if (next === null) return { text: 'Sin precio de lista', tone: 'muted' }
    if (next === (product.prices?.[key] ?? null)) return { text: 'Sin cambio', tone: 'muted' }
    return { text: `→ ${formatMoney(next)}`, tone: 'new' }
  }

  const setText = (key: MarginKey, value: string) => {
    setTexts((prev) => ({ ...prev, [key]: value }))
    setError(null)
  }

  const useGeneral = () => {
    setTexts({ kilo: '', half: '', quarter: '', unit: '' })
    setError(null)
  }

  async function save() {
    if (hasInvalid) {
      setError('Corregí los porcentajes marcados en rojo.')
      return
    }
    if (!changed) {
      onClose() // no cambió nada: no hace falta llamar a la API
      return
    }
    setSaving(true)
    setError(null)
    try {
      await updateProductMargins(product.id, body)
      onClose()
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') void save()
    if (e.key === 'Escape') onClose()
  }

  const onAnimationEnd = (e: AnimationEvent<HTMLTableRowElement>) => {
    if (e.animationName === LEAVE_ANIMATION) onLeft()
  }

  const busy = saving || leaving

  /** Una celda de la sub-fila. El div de adentro es el que se anima (alto de 0 al real). */
  const cell = (content: ReactNode, className?: string, key?: string) => (
    <td className={className} key={key}>
      <div className="margins-cell">
        <div className="margins-cell-inner">{content}</div>
      </div>
    </td>
  )

  const inputCell = (key: MarginKey, index: number) => {
    const line = previewLine(key)
    const invalid = parsed[key].kind === 'invalid'
    return cell(
      <>
        <label className="margin-field">
          <input
            className={`cost-input margin-input${invalid ? ' invalid' : ''}`}
            inputMode="decimal"
            autoFocus={index === 0}
            placeholder={toPercentInput(general[key])}
            value={texts[key]}
            disabled={busy}
            onChange={(e) => setText(key, e.target.value)}
            onKeyDown={onKeyDown}
            aria-label={`Margen por ${LABELS[key]} de ${product.name}`}
            aria-invalid={invalid}
          />
          <span aria-hidden="true">%</span>
        </label>
        <div className={`margin-preview ${line.tone}${upToDate || line.tone === 'error' ? '' : ' stale'}`}>
          {line.text}
        </div>
      </>,
      'num',
      key,
    )
  }

  return (
    <tr className={`margins-row${leaving ? ' leaving' : ''}`} onAnimationEnd={onAnimationEnd}>
      {cell(
        <>
          <div className="margins-title">Margen de este producto</div>
          <div className="calc-note">Vacío = margen general</div>
          <button type="button" className="link-btn" onClick={useGeneral} disabled={busy}>
            Usar el general
          </button>
          {error && <div className="field-error">{error}</div>}
        </>,
      )}
      {cell(
        <div className="margins-actions btn-pair">
          <button type="button" className="btn small primary" onClick={() => void save()} disabled={busy}>
            <StableLabel current={saving ? 'Guardando…' : 'Guardar'} all={['Guardar', 'Guardando…']} />
          </button>
          <button type="button" className="btn small ghost" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
        </div>,
        'num',
      )}
      {keys.map(inputCell)}
      {/* Por unidad hay un solo input (bajo la columna Kilo): se completan las otras dos columnas. */}
      {product.measure === 'UNIT' && (
        <>
          {cell(null, undefined, 'empty-1')}
          {cell(null, undefined, 'empty-2')}
        </>
      )}
      {cell(null)}
    </tr>
  )
}

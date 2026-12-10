import type { AnimationEvent } from 'react'
import { SaveCancelButtons } from './SaveCancelButtons'

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

interface BulkEditBarProps {
  label: string
  noun: { one: string; many: string }
  hint: string
  discardHint: string
  changesCount: number
  invalidCount: number
  error: string | null
  saving: boolean
  leaving: boolean
  confirmingDiscard: boolean
  onSave: () => void
  onCancel: () => void
  onKeepEditing: () => void
  onDiscard: () => void
  onAnimationEnd: (e: AnimationEvent<HTMLDivElement>) => void
}

/**
 * Barra fija abajo durante un cambio masivo: cuántos cambios hay, Guardar / Cancelar y, si se
 * cancela con cambios, la pregunta para descartarlos. El estado lo maneja useBulkEdit.
 */
export function BulkEditBar({
  label,
  noun,
  hint,
  discardHint,
  changesCount,
  invalidCount,
  error,
  saving,
  leaving,
  confirmingDiscard,
  onSave,
  onCancel,
  onKeepEditing,
  onDiscard,
  onAnimationEnd,
}: BulkEditBarProps) {
  const editedCount = changesCount + invalidCount
  return (
    <div
      className={`bulk-bar${leaving ? ' leaving' : ''}`}
      role="region"
      aria-label={label}
      onAnimationEnd={onAnimationEnd}
    >
      {confirmingDiscard ? (
        <>
          <div className="bulk-status" role="alert">
            <strong>¿Descartar {plural(editedCount, `${noun.one} editado`, `${noun.many} editados`)}?</strong>
            <div className="muted">{discardHint}</div>
          </div>
          <SaveCancelButtons
            className="bulk-actions"
            saving={false}
            disabled={leaving}
            onCancel={onKeepEditing}
            onSave={onDiscard}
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
              {changesCount === 0
                ? 'Sin cambios todavía'
                : plural(changesCount, `${noun.one} modificado`, `${noun.many} modificados`)}
            </strong>
            {invalidCount > 0 && (
              <span className="field-error"> · {plural(invalidCount, 'inválido', 'inválidos')}</span>
            )}
            <div className="muted">{hint}</div>
            {error && <div className="field-error">{error}</div>}
          </div>
          <SaveCancelButtons
            className="bulk-actions"
            saving={saving}
            disabled={leaving}
            saveDisabled={changesCount === 0}
            onCancel={onCancel}
            onSave={onSave}
            saveLabel="Guardar cambios"
          />
        </>
      )}
    </div>
  )
}

import { StableLabel } from './StableLabel'

interface SaveCancelButtonsProps {
  /** Muestra "Guardando…" y deshabilita los dos botones. */
  saving: boolean
  /** Deshabilita los dos botones (por ejemplo, mientras se cierra con animación). */
  disabled?: boolean
  /** Deshabilita solo el de guardar (por ejemplo, si no hay cambios). */
  saveDisabled?: boolean
  onCancel: () => void
  /** Si no se pasa, el botón de guardar es `type="submit"` y lo maneja el <form> que lo contiene. */
  onSave?: () => void
  saveLabel?: string
  savingLabel?: string
  cancelLabel?: string
  /** `danger` = la acción principal descarta algo (rojo en vez de terracota). */
  tone?: 'primary' | 'danger'
  reverse?: boolean
  className?: string
}

export function SaveCancelButtons({
  saving,
  disabled = false,
  saveDisabled = false,
  onCancel,
  onSave,
  saveLabel = 'Guardar',
  savingLabel = 'Guardando…',
  cancelLabel = 'Cancelar',
  tone = 'primary',
  reverse = false,
  className,
}: SaveCancelButtonsProps) {
  const busy = saving || disabled
  const cancelButton = (
    <button type="button" className="btn small ghost" onClick={onCancel} disabled={busy}>
      {cancelLabel}
    </button>
  )
  const saveButton = (
    <button
      type={onSave ? 'button' : 'submit'}
      className={`btn small ${tone}`}
      onClick={onSave}
      disabled={busy || saveDisabled}
    >
      <StableLabel current={saving ? savingLabel : saveLabel} all={[saveLabel, savingLabel]} />
    </button>
  )
  return (
    <div className={`btn-pair${className ? ` ${className}` : ''}`}>
      {reverse ? saveButton : cancelButton}
      {reverse ? cancelButton : saveButton}
    </div>
  )
}

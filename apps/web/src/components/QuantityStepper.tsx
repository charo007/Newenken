import type { KeyboardEvent, ReactNode } from 'react'
import type { MeasureDto } from '../dto/catalog.dto'
import { NoteField } from './NoteField'
import { parseQuantityInput, sanitizeQuantityInput, toQuantityInput } from '../format'

interface QuantityStepperProps {
  value: string
  onChange: (value: string) => void
  measure: MeasureDto
  step: number
  label: string
  disabled?: boolean
  autoFocus?: boolean
  inputClassName?: string
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void
  note?: ReactNode
}

/**
 * Input de cantidad con botones − y + a los costados. Nunca baja de 0: en 0 el − se deshabilita.
 * Se puede escribir cualquier cantidad a mano; los botones parten de lo escrito.
 */
export function QuantityStepper({
  value,
  onChange,
  measure,
  step,
  label,
  disabled = false,
  autoFocus,
  inputClassName,
  onKeyDown,
  note,
}: QuantityStepperProps) {
  // Si lo escrito no es válido, los botones parten de 0.
  const current = parseQuantityInput(value, measure) ?? 0
  const set = (quantity: number) => onChange(toQuantityInput(Math.max(0, quantity), measure))
  const unit = measure === 'WEIGHT' ? 'kg' : 'u.'
  const stepText = measure === 'WEIGHT' ? `${step} g` : `${step} u.`

  return (
    <div className="stepper">
      <button
        type="button"
        className="stepper-btn"
        onClick={() => set(current - step)}
        disabled={disabled || current <= 0}
        aria-label={`Restar ${stepText}`}
        title={`Restar ${stepText}`}
      >
        −
      </button>
      <NoteField note={note}>
        <input
          className={`cost-input stepper-input${inputClassName ? ` ${inputClassName}` : ''}`}
          inputMode={measure === 'WEIGHT' ? 'decimal' : 'numeric'}
          value={value}
          disabled={disabled}
          autoFocus={autoFocus}
          onChange={(e) => onChange(sanitizeQuantityInput(e.target.value, measure))}
          onKeyDown={onKeyDown}
          aria-label={`${label}, en ${measure === 'WEIGHT' ? 'kilos' : 'unidades'}`}
        />
      </NoteField>
      <span className="stepper-unit" aria-hidden="true">
        {unit}
      </span>
      <button
        type="button"
        className="stepper-btn"
        onClick={() => set(current + step)}
        disabled={disabled}
        aria-label={`Sumar ${stepText}`}
        title={`Sumar ${stepText}`}
      >
        +
      </button>
    </div>
  )
}

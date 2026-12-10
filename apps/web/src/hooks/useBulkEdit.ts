import { useState, type AnimationEvent } from 'react'

const BAR_LEAVE_ANIMATION = 'bulk-bar-out'

const RETURN_ANIMATION_MS = 350

type BulkPhase = 'off' | 'on' | 'leaving'

/** Lo que hace falta para guardar: cuántos cambios e inválidos hay y cómo mandarlos a la API. */
interface SaveOptions {
  changesCount: number
  invalidCount: number
  invalidMessage: string
  send: () => Promise<unknown>
}

/**
 * Estado del cambio masivo (precios de lista en Productos, stock en Stock): qué se escribió en
 * cada input, la confirmación para descartar, el guardado y las animaciones de entrada y salida.
 * Cada página calcula sus cambios a partir de `drafts`; este hook no sabe qué se está editando.
 */
export function useBulkEdit() {
  const [phase, setPhase] = useState<BulkPhase>('off')
  const [returning, setReturning] = useState(false)
  const [drafts, setDrafts] = useState<Record<number, string>>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)

  const start = () => {
    setDrafts({})
    setError(null)
    setConfirmingDiscard(false)
    setPhase('on')
  }

  const close = () => setPhase('leaving')

  const onBarAnimationEnd = (e: AnimationEvent<HTMLDivElement>) => {
    if (e.animationName !== BAR_LEAVE_ANIMATION) return
    setPhase('off')
    setDrafts({})
    setError(null)
    setReturning(true)
    setTimeout(() => setReturning(false), RETURN_ANIMATION_MS)
  }

  const setDraft = (id: number, value: string) => {
    // En React no se modifica el estado: se arma un objeto nuevo con el valor cambiado.
    setDrafts((prev) => ({ ...prev, [id]: value }))
    setError(null)
    setConfirmingDiscard(false) // si vuelve a editar, se entiende que sigue editando
  }

  /**
   * Cancelar: si no se editó nada, se cierra directo. Si hay algo editado, la barra pregunta
   * ahí mismo (con botones "Seguir editando" / "Descartar", sin el cuadro del navegador,
   * cuyos "Cancelar / Aceptar" se prestaban a confusión).
   */
  const cancel = (editedCount: number) => {
    if (editedCount > 0) setConfirmingDiscard(true)
    else close()
  }

  const discard = () => {
    setConfirmingDiscard(false)
    close()
  }

  async function save({ changesCount, invalidCount, invalidMessage, send }: SaveOptions) {
    if (invalidCount > 0) {
      setError(invalidMessage)
      return
    }
    if (changesCount === 0) {
      close()
      return
    }
    setSaving(true)
    setError(null)
    try {
      await send()
      close()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  return {
    bulk: phase !== 'off',
    leaving: phase === 'leaving',
    returning,
    drafts,
    setDraft,
    saving,
    error,
    confirmingDiscard,
    keepEditing: () => setConfirmingDiscard(false),
    start,
    cancel,
    discard,
    save,
    onBarAnimationEnd,
  }
}

import type { ReactNode } from 'react'

/**
 * Un input con una nota centrada debajo ("Antes: …" o un error). La nota no ocupa lugar en la
 * fila: la celda tiene que dejarle espacio abajo (clase `cost-cell editing`).
 */
export function NoteField({ note, children }: { note?: ReactNode; children: ReactNode }) {
  return (
    <span className="note-field">
      {children}
      {note}
    </span>
  )
}

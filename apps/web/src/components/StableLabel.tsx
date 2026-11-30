/**
 * Texto de un botón que cambia (por ejemplo "Guardar" → "Guardando…") sin que el botón
 * cambie de ancho: dibuja todos los textos encimados y deja visible solo el actual.
 * El botón toma el ancho del más largo, que no se ve pero ocupa lugar.
 */
export function StableLabel({ current, all }: { current: string; all: string[] }) {
  return (
    <span className="stable-label">
      {all.map((label) => (
        <span key={label} aria-hidden={label !== current} className={label === current ? undefined : 'hidden'}>
          {label}
        </span>
      ))}
    </span>
  )
}

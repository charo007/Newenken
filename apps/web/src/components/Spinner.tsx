/** Rueda de carga con un texto debajo, para cuando una pantalla está trayendo sus datos. */
export function Spinner({ label }: { label: string }) {
  return (
    <div className="state loading" role="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </div>
  )
}

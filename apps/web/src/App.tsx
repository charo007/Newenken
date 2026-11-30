import './App.css'
import { ProductsPage } from './pages/ProductsPage'
import { useHealth } from './useHealth'

const STATUS_LABEL = {
  checking: 'Conectando…',
  ok: 'Todo funcionando',
  'db-down': 'API ok · base caída',
  'api-down': 'API sin conexión',
} as const

const TABS = ['Stock', 'Compras', 'Pedidos', 'Estadísticas']

export default function App() {
  const health = useHealth()
  return (
    <div className="app">
      <header className="topbar">
        <h1>Newenken</h1>
        <span className={`status ${health}`} title="Estado del sistema">
          {STATUS_LABEL[health]}
        </span>
      </header>
      <nav className="tabs" aria-label="Secciones">
        <button className="tab active" type="button">
          Productos
        </button>
        {TABS.map((t) => (
          <button className="tab" type="button" key={t} disabled title="Próximamente">
            {t}
          </button>
        ))}
      </nav>
      <main>
        <ProductsPage />
      </main>
    </div>
  )
}

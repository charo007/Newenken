import { useState } from 'react'
import './App.css'
import { ProductsPage } from './pages/ProductsPage'
import { StockPage } from './pages/StockPage'
import { useHealth } from './hooks/useHealth'

const STATUS_LABEL = {
  checking: 'Conectando…',
  ok: 'Todo funcionando',
  'db-down': 'API ok · base caída',
  'api-down': 'API sin conexión',
} as const

/** Pestañas que ya funcionan. */
const PAGES = [
  { id: 'products', label: 'Productos' },
  { id: 'stock', label: 'Stock y compras' },
] as const

type PageId = (typeof PAGES)[number]['id']

/** Pestañas que todavía no están hechas. */
const UPCOMING = ['Pedidos', 'Estadísticas']

export default function App() {
  const health = useHealth()
  const [page, setPage] = useState<PageId>('products')
  return (
    <div className="app">
      <header className="topbar">
        <h1>Newenken</h1>
        <span className={`status ${health}`} title="Estado del sistema">
          {STATUS_LABEL[health]}
        </span>
      </header>
      <nav className="tabs" aria-label="Secciones">
        {PAGES.map((p) => (
          <button
            className={`tab${page === p.id ? ' active' : ''}`}
            type="button"
            key={p.id}
            aria-current={page === p.id ? 'page' : undefined}
            onClick={() => setPage(p.id)}
          >
            {p.label}
          </button>
        ))}
        {UPCOMING.map((t) => (
          <button className="tab" type="button" key={t} disabled title="Próximamente">
            {t}
          </button>
        ))}
      </nav>
      <main>{page === 'products' ? <ProductsPage /> : <StockPage />}</main>
    </div>
  )
}

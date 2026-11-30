# Base de datos

MySQL 8.4 accedida con Prisma 7. El modelo vive en [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) y su historial de cambios en `apps/api/prisma/migrations/`.

## Diagrama

```mermaid
erDiagram
  Category ||--o{ Product : "agrupa"
  Product ||--o{ MixIngredient : "es mix (mixId)"
  Product ||--o{ MixIngredient : "es ingrediente (ingredientId)"
  Purchase ||--o{ PurchaseItem : "contiene"
  Product ||--o{ PurchaseItem : "se compra"
  Supply ||--o{ ExtraPurchase : "se compra como"
  Customer ||--o{ CustomerOrder : "hace"
  CustomerOrder ||--o{ CustomerOrderItem : "contiene"
  Product ||--o{ CustomerOrderItem : "se vende"
  CustomerOrder ||--o{ Payment : "se paga con"
  Product ||--o{ StockMovement : "mueve stock"
  PurchaseItem ||--o{ StockMovement : "origina"
  CustomerOrderItem ||--o{ StockMovement : "origina"
  Settings {
    int id
  }
  User {
    int id
  }
```

`Settings` y `User` no se relacionan con otras tablas.

## Tablas

| Tabla | Para qué sirve |
|---|---|
| `User` | Usuarios que pueden entrar al sistema |
| `Settings` | Una sola fila (`id = 1`) con los márgenes generales y el redondeo |
| `Category` | Tipos de producto: frutos secos, harinas, semillas, cereales, etc. |
| `Product` | Productos y mixes. Guarda el costo vigente y, opcionalmente, márgenes propios |
| `MixIngredient` | Qué productos componen cada mix |
| `Purchase` | Compra de mercadería al proveedor, con envío y gastos extras |
| `PurchaseItem` | Cada producto de una compra, con su costo base y su costo efectivo |
| `Supply` | Insumos que se compran aparte (bolsas, etiquetas) y se suman al precio |
| `ExtraPurchase` | Cada compra de insumos: total, cantidad y costo por unidad |
| `Customer` | Clientes |
| `CustomerOrder` | Pedidos de clientes |
| `CustomerOrderItem` | Cada producto de un pedido, con el precio y el costo del momento |
| `Payment` | Pagos y señas de un pedido |
| `StockMovement` | Entradas y salidas de stock |

## Enums

| Enum | Valores |
|---|---|
| `ProductType` | `SIMPLE`, `MIX` |
| `Measure` | `WEIGHT` (por peso), `UNIT` (por unidad) |
| `Presentation` | `KILO`, `HALF`, `QUARTER`, `UNIT` |
| `PurchaseStatus` | `DRAFT`, `CONFIRMED` |
| `OrderStatus` | `OPEN`, `FINALIZED`, `CANCELED` |
| `MovementType` | `PURCHASE`, `SALE`, `RETURN`, `ADJUSTMENT`, `WASTE` |

## Convenciones del modelo

- **Dinero en `DECIMAL`**, nunca en `FLOAT`: evita errores de redondeo. Prisma devuelve estos valores como objetos `Decimal`.
- **Cantidades en gramos** para productos por peso, y en unidades para los productos por unidad. Se guardan con dos decimales porque un mix puede dividir una porción en partes que no son enteras (250 g entre 3 ingredientes).
- **El stock no se guarda como un número que se pisa.** El stock actual de un producto es la suma de sus `StockMovement`. Así hay historial y se pueden auditar diferencias.
- **Los precios de venta no se guardan.** Se calculan al mostrarlos a partir del costo, los márgenes y los insumos (ver [business-rules.md](business-rules.md)). Si cambia un margen, todo se actualiza solo.
- **Los pedidos y las compras guardan una foto del momento** (`unitPrice`, `unitCost`, `baseCost`, `effectiveCost`). Cambiar un costo o un margen después no altera lo que ya se vendió.
- **Márgenes opcionales por producto:** si `Product.kiloMargin` (u otro) es `NULL`, se usa el general de `Settings`.
- **Mixes personalizados:** son un `Product` de tipo `MIX` con `isCustom = true`, creado para un solo pedido.

## Trabajar con migraciones

Una migración es un archivo SQL que describe un cambio en la base. El conjunto de migraciones es el historial exacto de cómo se construyó, y es lo que se aplica en cualquier otro entorno (incluido producción).

**Cambiar el modelo:**

1. Editar `apps/api/prisma/schema.prisma`.
2. Desde `apps/api`:
   ```bash
   pnpm exec prisma migrate dev --name descripcion_corta_en_ingles
   pnpm exec prisma generate
   ```
3. Subir a Git el cambio del esquema **y** la nueva carpeta dentro de `prisma/migrations/`.

**Aplicar migraciones ya existentes** (en una máquina nueva o en el servidor):

```bash
pnpm exec prisma migrate deploy
```

**Reglas:**

- No editar a mano una migración que ya se subió a Git. Si hay un error, se corrige con una migración nueva.
- `migrate dev` es para desarrollo (puede pedir resetear la base); `migrate deploy` es para producción (nunca borra nada).
- `pnpm exec prisma migrate reset` borra y recrea toda la base. Usarlo solo en desarrollo.

**Migraciones aplicadas hasta ahora:**

| Migración | Contenido |
|---|---|
| `20261119010118_initial_model` | Las 14 tablas del modelo |

## Pendientes de la base de datos

- **Seed** (carga inicial): crear la fila de `Settings` con `id = 1`, las categorías y el catálogo del proveedor, importados desde el Excel.
- Crear un usuario de MySQL propio para la aplicación, con permisos limitados, en lugar de conectarse como `root`.
- Definir una política de backups (ver [infrastructure.md](infrastructure.md)).

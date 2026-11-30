# Newenken

Sistema web de **control de stock y pedidos** para un emprendimiento de frutos secos y almacén natural. Reemplaza las planillas de Excel que se usaban para calcular precios, registrar las compras al proveedor, llevar el stock y tomar los pedidos de los clientes.

Se usa desde el navegador (computadora, celular o tablet) y está pensado para instalarse como app (PWA).

> **Estado:** en desarrollo. El entorno, la base de datos y el modelo de datos están listos; falta construir la API y las pantallas. Ver el [roadmap](docs/roadmap.md).

## Funcionalidades

| Módulo | Qué hace | Estado |
|---|---|---|
| Entorno y base de datos | Monorepo, Docker, MySQL y modelo de datos con migraciones | ✅ Listo |
| Productos | Catálogo del proveedor por categoría, con costo por kilo o unidad. Márgenes generales (kilo, medio, cuarto) y editables por producto | 🚧 Pantalla de solo lectura lista (precios calculados); edición pendiente |
| Compras | Armar una compra al proveedor, ver el gasto, confirmarla y sumarla al stock. El envío y los gastos extras se reparten entre los productos | ⏳ Planificado |
| Compra extra | Bolsas y otros insumos: precio total ÷ unidades = costo que se suma al precio de cada producto | ⏳ Planificado |
| Stock | Solo lo que hay en stock, con el precio final de venta por kilo, medio y cuarto | ⏳ Planificado |
| Mixes | Mezclas en partes iguales; al venderlas descuentan stock de cada ingrediente | ⏳ Planificado |
| Pedidos | Pedido por cliente con ticket, seña y pagos, estado de entrega y descarga como imagen | ⏳ Planificado |
| Estadísticas | Gastado en compras vs. ganancias por ventas | ⏳ Planificado |
| Catálogo compartible | Tablas con buen diseño para exportar como imagen o flyer | ⏳ Planificado |

Las reglas de negocio están explicadas en [docs/business-rules.md](docs/business-rules.md).

## Tecnologías

| Capa | Tecnología |
|---|---|
| Lenguaje | TypeScript en todo el proyecto |
| Runtime | Node.js 26 y pnpm 10 |
| Frontend | React 19 + Vite 8 |
| Backend | Fastify 5 |
| Base de datos | MySQL 8.4 |
| ORM | Prisma 7 con `@prisma/adapter-mariadb` |
| Servidor web y proxy | Caddy 2 |
| Contenedores | Docker y Docker Compose |
| Organización del código | Monorepo con pnpm workspaces |
| CI/CD *(planificado)* | GitHub Actions + GitHub Container Registry |
| Hosting *(planificado)* | Oracle Cloud, solo recursos Always Free |

Las versiones exactas están en cada `package.json`. Por qué se eligió cada cosa: [docs/decisions.md](docs/decisions.md).

## Arquitectura

```mermaid
flowchart LR
  U["Navegador<br/>PC, celular o tablet"] --> C["Caddy<br/>puerto 8080 local"]
  C -->|"/api/*"| A["API Fastify<br/>puerto 3000"]
  C -->|"resto"| W[("Front React<br/>archivos estáticos")]
  A --> P["Prisma"] --> D[("MySQL 8.4")]
```

Caddy es el único punto de entrada: sirve el front y reenvía todo lo que empieza con `/api` a la API. La API es la única que habla con la base de datos.

## Estructura del repositorio

```
Newenken/
├── apps/
│   ├── api/                  API (Fastify + Prisma)
│   │   ├── src/server.ts
│   │   ├── prisma/
│   │   │   ├── schema.prisma     modelo de datos
│   │   │   └── migrations/       historial de cambios de la base
│   │   ├── prisma7.config.ts     configuración de Prisma
│   │   ├── generated/            código generado por Prisma (no se sube)
│   │   └── Dockerfile
│   └── web/                  Front (React + Vite)
│       ├── src/
│       ├── Caddyfile
│       └── Dockerfile
├── docs/                     documentación
├── docker-compose.yml        base de datos + API + web
├── .env.example              plantilla de variables de entorno
├── CLAUDE.md                 reglas del proyecto para Claude Code
└── package.json              define los workspaces y los scripts
```

## Inicio rápido

Requisitos: Git, Node 26 y Docker. La guía completa, desde cero en Fedora, está en [docs/setup.md](docs/setup.md).

```bash
git clone git@github.com:charo007/Newenken.git
cd Newenken
pnpm install

cp .env.example .env            # editar y poner una contraseña real
# crear apps/api/.env (ver docs/setup.md, sección "Configuración")

docker compose up -d --wait db  # levanta MySQL
cd apps/api
pnpm exec prisma migrate deploy       # crea las tablas
pnpm exec prisma generate             # genera el cliente de Prisma
cd ../..

pnpm run dev:api                 # terminal 1 → http://localhost:3000/api/health
pnpm run dev:web                 # terminal 2 → http://localhost:5173
```

## Comandos útiles

Todos se ejecutan desde la raíz, salvo los de Prisma, que van en `apps/api`.

| Para qué | Comando |
|---|---|
| Instalar dependencias | `pnpm install` |
| Levantar solo la base de datos | `docker compose up -d --wait db` |
| API en modo desarrollo | `pnpm run dev:api` |
| Web en modo desarrollo | `pnpm run dev:web` |
| Todo en Docker (http://localhost:8080) | `docker compose up --build` |
| Apagar los contenedores | `docker compose down` |
| ⚠️ Apagar **y borrar la base de datos** | `docker compose down -v` |
| Compilar la API | `pnpm --filter ./apps/api run build` |
| Revisar el código del front | `pnpm --filter ./apps/web run lint` |
| Aplicar migraciones existentes | `pnpm exec prisma migrate deploy` *(en `apps/api`)* |
| Crear una migración tras cambiar el esquema | `pnpm exec prisma migrate dev --name <nombre>` *(en `apps/api`)* |
| Regenerar el cliente de Prisma | `pnpm exec prisma generate` *(en `apps/api`)* |
| Explorar los datos en el navegador | `pnpm exec prisma studio` *(en `apps/api`)* |
| Consola de MySQL | `docker compose exec db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" newenken'` |
| Backup de la base | `docker compose exec -T db sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" newenken' > backup.sql` |
| Restaurar un backup | `docker compose exec -T db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" newenken' < backup.sql` |

## Variables de entorno

| Archivo | Variable | Para qué |
|---|---|---|
| `.env` (raíz) | `MYSQL_ROOT_PASSWORD` | Contraseña de root de MySQL. Se aplica solo al crear el volumen |
| `.env` (raíz) | `MYSQL_DATABASE` | Nombre de la base (`newenken`) |
| `apps/api/.env` | `DATABASE_URL` | Conexión que usa el CLI de Prisma para migrar |
| `apps/api/.env` | `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_NAME` | Conexión que usa la API en tiempo de ejecución |

Los `.env` **nunca se suben a Git**. La plantilla pública es `.env.example`.

## Documentación

| Documento | Contenido |
|---|---|
| [docs/setup.md](docs/setup.md) | Instalación desde cero, configuración y problemas frecuentes |
| [docs/database.md](docs/database.md) | Modelo de datos, diagrama y trabajo con migraciones |
| [docs/business-rules.md](docs/business-rules.md) | Cómo se calculan los precios, el stock, los mixes, los pedidos y los pagos |
| [docs/decisions.md](docs/decisions.md) | Decisiones técnicas y por qué se tomaron |
| [docs/infrastructure.md](docs/infrastructure.md) | Plan de despliegue en Oracle Cloud, CI/CD y backups |
| [docs/roadmap.md](docs/roadmap.md) | Qué está hecho, qué sigue y la bitácora del proyecto |

## Flujo de trabajo

- Los mensajes de commit siguen el formato `tipo: descripción`, con los tipos `feat`, `fix`, `docs`, `chore` y `refactor`. Por ejemplo: `feat: modelo de datos con Prisma`.
- Cada cambio en `schema.prisma` va acompañado de su migración, y la carpeta `prisma/migrations` se sube a Git.
- Los nombres de modelos, atributos y variables en el código están en **inglés**. La interfaz y la documentación, en español.
- Todo lo que se haga en Oracle Cloud usa **únicamente** recursos Always Free (ver [CLAUDE.md](CLAUDE.md)).


## Puesta en marcha local (resumen)

```bash
pnpm install
pnpm run db:up        # levanta MySQL en Docker
pnpm run db:migrate   # crea las tablas
pnpm run db:seed      # carga el catálogo (110 productos y 8 mixes)
pnpm run test:api     # tests del motor de precios
pnpm run dev:api      # API en http://localhost:3000
pnpm run dev:web      # web en http://localhost:5173
```

Requiere `apps/api/.env` (ver `apps/api/.env.example`).

Endpoints: `GET /api/health`, `GET /api/settings`, `GET /api/catalog`, `PATCH /api/products/:id/cost` (precio de lista de un producto) y `PATCH /api/products/costs` (cambio masivo, solo los productos que cambiaron), `PATCH /api/products/:id/margins` (márgenes propios; `null` = general) y `GET /api/products/:id/price-preview?kilo=35` (precios con otros márgenes, sin guardar). Las formas de los datos están en `apps/api/src/dto/`.

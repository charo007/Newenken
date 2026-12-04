# Roadmap y seguimiento

Qué está hecho, qué sigue y cómo fue avanzando el proyecto. Se actualiza al terminar cada tarea importante.

✅ hecho · 🚧 en curso · ⏳ pendiente

## Fase 0: entorno y base de datos ✅

- ✅ Entorno de desarrollo en Fedora: Git, SSH, Node 26 con nvm, Docker
- ✅ Monorepo con pnpm workspaces (`apps/api`, `apps/web`)
- ✅ API mínima con Fastify y endpoint `/api/health`
- ✅ Front mínimo con React + Vite que consulta la API
- ✅ Dockerfiles de la API y del front, con Caddy como servidor web y proxy
- ✅ Docker Compose con MySQL, API y web funcionando de punta a punta
- ✅ Relevamiento del Excel original y definición de las reglas de negocio
- ✅ Modelo de datos con Prisma y primera migración (`initial_model`, 14 tablas)
- ✅ Cuenta de Oracle Cloud creada (Chile Central) y regla de usar solo Always Free
- ✅ Documentación inicial

## Fase 1: cimientos de la API ⏳

- ⏳ Cliente de Prisma en la API (`src/lib/prisma.ts`) con el adaptador de MariaDB/MySQL
- ⏳ **Seed**: crear `Settings` (`id = 1`), categorías y el catálogo del proveedor importado desde el Excel
- ⏳ **Motor de precios**: función pura que calcula precio por kilo, medio, cuarto y unidad, con márgenes por producto, bolsa y redondeo. Con tests
- ⏳ Endpoints base: estado con chequeo de la base, configuración, categorías y productos con precios calculados
- ⏳ Pasar las variables `DATABASE_*` al contenedor `api` en `docker-compose.yml`
- ⏳ Agregar `prisma generate` al Dockerfile de la API

## Fase 2: catálogo y compras ⏳

- 🚧 Pantalla **Productos**: tablas por categoría ✅, edición del precio de lista (individual y masiva) ✅, margen propio por producto con vista previa del precio ✅, alta de productos ⏳
- ⏳ Pantalla **Compras**: armar la compra, resumen y total, envío y extras, confirmar y sumar al stock
- ⏳ Reparto del envío y los extras por valor al confirmar
- ⏳ Solapa **Compra extra** e insumos (bolsas)
- ⏳ Gestión de mixes: ingredientes y costo calculado

## Fase 3: stock y pedidos ⏳

- ⏳ Pantalla **Stock**: solo productos con stock, con el precio final por kilo, medio y cuarto
- ⏳ **Pedidos**: cliente, botones +/−, ticket, finalizar, editar y cancelar
- ⏳ Descuento de stock al finalizar, incluida la división de los mixes en partes iguales
- ⏳ Pagos y señas (*Pagado $X · Falta $Y*) y estado de entrega
- ⏳ Descarga del ticket como imagen PNG

## Fase 4: estadísticas y catálogo ⏳

- ⏳ Pantalla de **Estadísticas**: gastado en compras, ventas, cobrado, pendiente y ganancia
- ⏳ **Catálogo compartible** con buen diseño, exportable como imagen y compartible por WhatsApp
- ⏳ Alertas de stock mínimo

## Fase 5: seguridad y calidad ⏳

- ⏳ **Login** (usuario y contraseña con hash)
- ⏳ Validación de los datos que llegan a la API
- ⏳ Tests de las reglas de negocio (precios, stock, pagos)
- ⏳ Instalable como PWA
- ⏳ Usuario de MySQL propio para la aplicación, sin usar `root`

## Infraestructura (en paralelo) ⏳

- ⏳ CI con GitHub Actions: lint, tests y build en cada pull request
- ⏳ Protección de la rama `main` y trabajo con ramas y pull requests
- ⏳ Crear la VM Always Free en Oracle Cloud
- ⏳ Primer despliegue con la aplicación vacía
- ⏳ Dominio y HTTPS
- ⏳ Backups diarios con copia fuera de Oracle, y prueba de restauración

> Regla: no se cargan datos reales en el servidor público hasta tener el login terminado.

## Pendientes técnicos conocidos

- **Contenedor `api` sin acceso a la base:** `docker-compose.yml` no le pasa las variables `DATABASE_*`, y el Dockerfile no ejecuta `prisma generate`. Hay que resolverlo cuando la API empiece a usar la base.
- **Despliegue de migraciones:** el contenedor de producción necesita poder ejecutar `prisma migrate deploy` (el CLI es una dependencia de desarrollo).
- **Compatibilidad de módulos:** la API usa `module: NodeNext`. Al importar el cliente generado de Prisma puede ser necesario ajustar las rutas de importación. Verificar al conectar.
- **Versiones de TypeScript distintas:** la API usa `^7.0.2` y el front `~6.0.3`. Confirmar que es intencional o unificar.
- **Archivos generados por `prisma init`:** en `apps/api` se crearon `.agents/`, `.claude/`, `.windsurf/` y `skills-lock.json` (guías para asistentes de IA). Decidir si se mantienen en el repositorio o se agregan al `.gitignore`.
- **Falta `apps/api/.env.example`:** agregar una plantilla con las variables de la API.
- **`apps/web/README.md`** es el de la plantilla de Vite: reemplazarlo por un enlace al README principal.
- **Versión de Node:** fijarla con un archivo `.nvmrc` (`26`) y el campo `engines` en `package.json`.
- **Scripts de Prisma:** agregar atajos en el `package.json` raíz (por ejemplo `db:up`, `db:migrate`, `db:studio`).

## Bitácora

| Fecha | Qué pasó |
|---|---|
| 2026-11-06 | Inicio del proyecto: entorno de desarrollo, monorepo y API mínima |
| 2026-11-15 | Todo el stack (MySQL, API y web con Caddy) corriendo en Docker, con el chequeo de estado en verde |
| 2026-11-18 | Cuenta de Oracle Cloud creada. Se relevó el Excel y se definieron las reglas de negocio |
| 2026-11-18 | Modelo de datos con Prisma y primera migración aplicada (`initial_model`) |
| 2026-11-30 | Documentación inicial del proyecto |
| 2026-11-30 | Página de Productos: tema claro, categorías plegables con un color propio y precios por peso en negrita |
| 2026-11-30 | Redondeo de precios definido: hacia arriba a la decena y después a la centena (menos de $50 baja, más sube, $50 queda) |
| 2026-11-30 | Edición del precio de lista: de a un producto o cambio masivo (solo se envían los modificados). DTOs explícitos en API y front. Arreglado el listado de ingredientes de los mixes |
| 2026-11-30 | Margen propio por producto: se edita por presentación desde la tabla, con vista previa del precio de venta calculada por la API |
| 2026-12-03 | Colores y tipografías de la marca (Fraunces y DM Sans, paleta de los flyers). Botones Guardar/Cancelar más chicos y en un componente único (`SaveCancelButtons`). Arreglado el botón Cancelar tapado en el editor de márgenes. Cancelar el cambio masivo pregunta en la barra, solo si hay precios editados |

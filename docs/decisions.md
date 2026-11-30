# Decisiones técnicas

Registro de las decisiones importantes del proyecto, con el motivo de cada una. Sirve para recordar por qué algo está como está antes de cambiarlo.

## Tecnología

| # | Decisión | Por qué | Alternativa descartada |
|---|---|---|---|
| 1 | **TypeScript en todo el proyecto** (front y back) | Un solo lenguaje. Los tipos (`Product`, `CustomerOrder`...) se pueden compartir. Despliegue liviano | .NET: excelente, pero no justifica sumar otro ecosistema para una app de este tamaño |
| 2 | **Aplicación web instalable (PWA)** | Funciona en computadora, celular y tablet con un solo código | App nativa por plataforma |
| 3 | **Monorepo con pnpm workspaces** (`apps/api`, `apps/web`) | Un solo repositorio, una sola instalación de dependencias y un solo pipeline | Dos repositorios separados |
| 4 | **React + Vite** para el front | Ecosistema amplio y herramientas ágiles | — |
| 5 | **Fastify** para la API | Simple y rápido, adecuado al tamaño del proyecto | NestJS: más estructura, pero más pesado para empezar |
| 6 | **MySQL 8.4** | Decisión inicial del proyecto; cubre sobradamente la necesidad | PostgreSQL |
| 7 | **Prisma 7** como ORM | Migraciones versionadas y tipos generados desde el esquema | Escribir SQL a mano |
| 8 | **Caddy** como servidor web y proxy | Sirve el front, reenvía `/api` y en producción obtiene el HTTPS solo | nginx: exige configurar los certificados a mano |
| 9 | **Docker Compose** para base de datos, API y web | El entorno es idéntico en la computadora y en el servidor | Instalar todo a mano |
| 10 | **Nombres en inglés en el código**, interfaz en español | Es la convención de la industria y mantiene el código consistente | Nombres en español |

## Datos

| # | Decisión | Por qué |
|---|---|---|
| 11 | **Dinero en `DECIMAL`**, nunca `FLOAT` | El punto flotante genera errores de redondeo; es el error clásico al migrar de Excel |
| 12 | **Stock como movimientos**, no como número | Da historial y permite auditar diferencias |
| 13 | **Cantidades en gramos** | Un solo tipo de dato, sin conversiones. Permite dividir mixes en partes iguales |
| 14 | **Precios calculados, no guardados** | Cambiar un margen actualiza todo automáticamente |
| 15 | **Foto del precio y del costo en cada ítem de pedido y de compra** | Los cambios futuros no alteran lo ya vendido ni distorsionan las ganancias |
| 26 | **DTOs explícitos en la API y en el front** (`src/dto/` en cada app, uno copia del otro) | Se lee en un solo lugar qué manda y qué recibe cada endpoint. TypeScript no verifica el JSON que llega por la red, así que los tipos tienen que coincidir a mano |
| 27 | **El cambio masivo manda solo los productos modificados**, en una transacción | Menos datos para procesar, no se pisan precios que no se tocaron y se guardan todos o ninguno |
| 28 | **El precio de lista de un mix no se edita** (ni en el front ni en la API) | Es el promedio de sus ingredientes: se actualiza solo |
| 29 | **La vista previa de precios la calcula la API** (`GET /api/products/:id/price-preview`), no el front | El cálculo vive en un solo lugar (`lib/catalog-pricing.ts`), así la vista previa siempre coincide con lo que se guarda |
| 30 | **Margen propio vacío = margen general**; escrito queda fijo aunque coincida con el general | Permite fijar el margen de un producto aunque después cambie el general |

## Reglas de negocio

| # | Decisión | Por qué |
|---|---|---|
| 16 | **El stock se descuenta al finalizar el pedido** | Un pedido armado ya no debe contarse para otro |
| 17 | **Entrega y pago son independientes**, con pagos parciales (seña) | En el negocio se paga antes o después de entregar |
| 18 | **Envío y gastos extras se reparten por valor** entre los productos de la compra | Ningún producto queda cargado de más. Es simple, y sirve también para productos por unidad, que no tienen peso |
| 19 | **El costo vigente es el de la última compra** | Es lo que cuesta reponer la mercadería; se puede editar a mano |
| 20 | **Las bolsas se suman por unidad vendida**, con costo calculado desde la solapa "Compra extra" | Las bolsas se compran por separado de la mercadería |
| 21 | **Los mixes se dividen en partes iguales** y descuentan stock de los ingredientes | Simplifica el cálculo; el stock de los ingredientes siempre queda exacto |

## Infraestructura

| # | Decisión | Por qué |
|---|---|---|
| 22 | **Oracle Cloud, solo recursos Always Free** | Es la única opción gratuita con recursos reales y permanentes (ver [infrastructure.md](infrastructure.md)). Regla fija en [CLAUDE.md](../CLAUDE.md) para no generar cargos |
| 23 | **GitHub Actions + GitHub Container Registry** para CI/CD | Integrado con el repositorio y gratuito dentro de su cupo |
| 24 | **El puerto de MySQL solo escucha en `127.0.0.1`** | Que no sea accesible desde la red. En producción no se publica en absoluto |
| 25 | **Los `.env` no se suben a Git** | Contienen contraseñas. Se publica una plantilla (`.env.example`) |

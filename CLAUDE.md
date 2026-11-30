# Reglas del proyecto Newenken

## Oracle Cloud
- Usar EXCLUSIVAMENTE recursos "Always Free". Nunca proponer ni crear recursos pagos.
- Cuenta Free Tier, nunca hacer "Upgrade to Pay As You Go".
- Antes de crear un recurso, verificar que figure como Always Free.
- Región de origen: Chile Central (Santiago).

## Proyecto
Sistema web de control de stock y pedidos para un emprendimiento de frutos secos. Resumen, stack y comandos en `README.md`; detalle en `docs/`.

## Convenciones
- Código (modelos, atributos, variables, funciones) en **inglés**. Interfaz y documentación en **español**.
- Dinero siempre en `DECIMAL` / `Decimal`, nunca `float`. Stock en gramos (productos por peso) o unidades.
- Los precios de venta se **calculan**, no se guardan. Reglas en `docs/business-rules.md`.
- Todo cambio en `apps/api/prisma/schema.prisma` lleva su migración (`pnpm exec prisma migrate dev --name ...`, desde `apps/api`) y se sube la carpeta `prisma/migrations`. Nunca editar una migración ya subida.
- Commits con el formato `tipo: descripción` (`feat`, `fix`, `docs`, `chore`, `refactor`).
- Nunca subir archivos `.env`.
- **DTOs explícitos en los dos lados.** Cada endpoint tiene sus DTOs (lo que recibe y lo que devuelve) en `apps/api/src/dto/*.dto.ts`, y una copia idéntica en `apps/web/src/dto/*.dto.ts`. Los handlers declaran su tipo de retorno con el DTO (`async (): Promise<CatalogDto> => ...`). Si cambia un DTO, se cambian los dos archivos en el mismo commit.
- Dinero que **entra** a la API: como texto con punto decimal (`"20400.50"`), validado con JSON Schema en la ruta.

## Comandos
- Desde la raíz del repositorio: `pnpm install`, `pnpm run dev:api`, `pnpm run dev:web`, `docker compose up -d --wait db`.
- Los comandos de Prisma se ejecutan desde `apps/api` (la configuración está en `prisma7.config.ts`).

## Documentación
Al terminar una tarea importante, actualizar `docs/roadmap.md` (checklist y bitácora) y los documentos que cambien.

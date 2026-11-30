# Infraestructura y despliegue

> **Estado:** planificado. Lo único hecho hasta ahora es la **cuenta de Oracle Cloud** (región de origen: Chile Central, Santiago). El servidor, el pipeline y los backups están por construirse.

## Entornos

| Entorno | Cómo corre | Dónde |
|---|---|---|
| Desarrollo | Vite + `tsx` en la computadora, MySQL en Docker | Local |
| Local con Docker | `docker compose up --build` | Local, http://localhost:8080 |
| Producción *(planificado)* | Docker Compose en una VM de Oracle Cloud | Oracle Cloud, Chile Central |

## Reglas para Oracle Cloud

El objetivo es **no pagar nada**. Estas reglas están también en [CLAUDE.md](../CLAUDE.md).

- Usar **exclusivamente recursos Always Free**. Verificar que cada recurso figure como tal antes de crearlo.
- **Nunca** aceptar el "Upgrade to Pay As You Go".
- Tener activada la **verificación en dos pasos** (MFA) en la cuenta.
- Tener una **alerta de presupuesto de USD 1** (Billing → Budgets) como red de seguridad.
- La región de origen no se puede cambiar. Es Chile Central (Santiago).
- Oracle puede recuperar instancias gratuitas con muy poco uso durante un período largo. Es una razón más para tener backups fuera de Oracle.

## Servidor *(planificado)*

- Una VM **ARM (Ampere A1)** dentro del tope Always Free. Verificar los límites vigentes en la página oficial del Free Tier al crearla.
- Las imágenes de Docker se tienen que construir para **`linux/arm64`**.
- A veces una región no tiene capacidad ARM gratuita ("Out of capacity"). Conviene crear la VM con tiempo.
- **Red:** abrir solo los puertos 22 (SSH), 80 y 443. **MySQL no se expone nunca**: en producción se quita el mapeo de puertos de la base.
- Un dominio apuntando al servidor, para que Caddy obtenga y renueve el certificado HTTPS automáticamente.
- En el servidor viven `/opt/newenken/docker-compose.yml` y un `.env` con las contraseñas, que no se sube a Git.

## CI/CD con GitHub Actions *(planificado)*

```mermaid
flowchart LR
  G["git push / merge a main"] --> A["GitHub Actions"]
  A --> T["lint + tests + build"]
  T --> I["Imágenes Docker<br/>linux/arm64"]
  I --> R["GitHub Container<br/>Registry"]
  R --> S["SSH al servidor"]
  S --> U["docker compose pull + up<br/>prisma migrate deploy"]
```

- **CI (integración continua):** en cada pull request corre lint, tests y build. Si falla, no se mergea.
- **CD (despliegue continuo):** al mergear a `main` se construyen las imágenes, se publican en GHCR y se despliegan en el servidor por SSH. Después se aplican las migraciones con `prisma migrate deploy`.
- **Secrets de GitHub** (Settings → Secrets and variables → Actions): `SERVER_HOST`, `SERVER_USER`, `SERVER_SSH_KEY`.
- El nombre de la imagen en GHCR tiene que ir en **minúsculas** (`ghcr.io/charo007/newenken-api`).
- Proteger la rama `main` para exigir que el CI pase (Settings → Branches).

## Backups *(planificado)*

La base de datos es lo más importante del negocio.

- `mysqldump` diario programado con cron en el servidor.
- Copia en **otro lugar fuera de Oracle** (por ejemplo, Google Drive).
- **Probar restaurar** al menos una vez. Un backup que nunca se probó no es un backup.

Los comandos de backup y restauración manuales están en el [README](../README.md#comandos-útiles).

## Seguridad antes de publicar

La aplicación va a estar en internet con datos del negocio. **No se cargan datos reales en el servidor público hasta tener el login funcionando.**

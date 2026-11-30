# Puesta en marcha

Guía para dejar el proyecto funcionando en una computadora nueva. Probada en **Fedora 44**.

## 1. Requisitos

### Git y clave SSH

```bash
sudo dnf upgrade -y
sudo dnf install -y git
git config --global user.name "Tu Nombre"
git config --global user.email "tu-email@ejemplo.com"
git config --global init.defaultBranch main

ssh-keygen -t ed25519 -C "tu-email@ejemplo.com"   # Enter a todo
cat ~/.ssh/id_ed25519.pub                          # copiar y pegar en GitHub → Settings → SSH and GPG keys
ssh -T git@github.com                              # debe saludarte con tu usuario
```

### Node.js con nvm

Se usa la misma versión mayor que en los Dockerfiles (`node:26-alpine`), para que desarrollo y producción se comporten igual.

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
# cerrar y abrir la terminal
nvm install 26
node -v    # v26.x
npm -v
```

### Docker

```bash
sudo dnf install -y moby-engine docker-compose
sudo systemctl enable --now docker
sudo usermod -aG docker $USER      # cerrar sesión y volver a entrar
docker run --rm hello-world
docker compose version
```

Si `docker compose` no existe, probar con `docker-compose` (con guion) en todos los comandos.

## 2. Clonar e instalar

```bash
git clone git@github.com:charo007/Newenken.git
cd Newenken
npm install
```

> Todos los comandos `npm` y `docker compose` se ejecutan desde la **raíz** del repositorio, salvo los de Prisma, que van en `apps/api`.

## 3. Configuración

Hay dos archivos `.env`. Ninguno se sube a Git.

**`.env` en la raíz** (lo lee Docker Compose):

```bash
cp .env.example .env
```

```
MYSQL_ROOT_PASSWORD=una-contraseña-larga
MYSQL_DATABASE=newenken
```

**`apps/api/.env`** (lo leen Prisma y la API). Usar la misma contraseña que arriba:

```
DATABASE_URL="mysql://root:TU_PASSWORD@127.0.0.1:3306/newenken"
DATABASE_HOST=127.0.0.1
DATABASE_PORT=3306
DATABASE_USER=root
DATABASE_PASSWORD=TU_PASSWORD
DATABASE_NAME=newenken
```

Usar una contraseña solo con letras y números: símbolos como `@ : / #` rompen la `DATABASE_URL`.

## 4. Base de datos

```bash
docker compose up -d --wait db       # levanta MySQL y espera a que esté listo
cd apps/api
npx prisma migrate deploy            # aplica las migraciones existentes
npx prisma generate                  # genera el cliente de Prisma
cd ../..
```

Verificar que se crearon las tablas:

```bash
docker compose exec db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" newenken -e "SHOW TABLES;"'
```

Tienen que aparecer **15 filas**: las 14 tablas del modelo (ver [database.md](database.md)) más `_prisma_migrations`. El aviso de que usar la contraseña en la línea de comandos no es seguro se puede ignorar: es un contenedor local.

## 5. Ejecutar el proyecto

### Modo desarrollo (para programar)

Recarga automática al guardar. Necesita la base de datos levantada (paso 4).

```bash
npm run dev:api     # terminal 1
npm run dev:web     # terminal 2
```

| Servicio | URL |
|---|---|
| Web | http://localhost:5173 |
| API (estado) | http://localhost:3000/api/health |
| Prisma Studio (`npx prisma studio` en `apps/api`) | http://localhost:5555 |

En desarrollo, Vite reenvía `/api` a `localhost:3000` (configurado en `apps/web/vite.config.ts`).

### Modo Docker (igual que en producción)

```bash
docker compose up --build
```

Abrir http://localhost:8080. Caddy sirve el front y reenvía `/api` a la API. Para apagar: `Ctrl+C` y `docker compose down`.

## 6. Comprobar que todo anda

```bash
curl -i http://localhost:8080/api/health     # modo Docker
```

Debe responder `HTTP/1.1 200 OK` con `{"status":"ok","time":"..."}`. En el navegador, la página debe mostrar **"API: ok"**.

## 7. Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| `npm error No workspaces found` | Se ejecutó desde una subcarpeta. Volver a la raíz del repositorio |
| `ENOENT ... package.json` en la raíz | Falta el `package.json` raíz o se está en otra carpeta. Verificar con `ls` |
| `permission denied ... docker.sock` | El usuario todavía no está en el grupo `docker`. Cerrar sesión y volver a entrar |
| `Can't reach database server` | MySQL no está levantado. Ejecutar `docker compose up -d --wait db` |
| `Authentication failed` | La contraseña de `apps/api/.env` no coincide con la de la raíz, o quedó un volumen viejo (ver abajo) |
| Cambié `MYSQL_ROOT_PASSWORD` y no toma efecto | MySQL solo aplica la contraseña al crear el volumen. Si no hay datos importantes: `docker compose down -v` y volver a levantar. **Esto borra la base** |
| Puerto 3306, 3000, 5173 u 8080 ocupado | Hay otro programa usándolo. Cerrarlo o cambiar el puerto en `docker-compose.yml` |
| El `docker compose up` falla al construir con `npm ci` | Falta o está desactualizado el `package-lock.json`. Ejecutar `npm install` y subir el cambio |

# Finanzas Nómada — backend

API en NestJS y TypeScript, con PostgreSQL y TypeORM. La moneda de presentación es USD. Los importes se guardan en positivo. Los gastos previstos van en `transactions` con estado `pending`; no hay tabla `commitments`.

## Partida doble

Una transacción `posted` es un asiento y sus patas son las filas de `lines`.

- `side` dice si la línea va al débito o al crédito. `amount` es siempre positivo y está en la moneda de la transacción (`transactions.currency_id`).
- Débitos y créditos cuadran en esa moneda. Por ejemplo, comprar 0.001 BTC con 100 USD queda así: débito de 100 a Binance BTC con `quantity` 0.001, y crédito de 100 a Bank of America.
- `quantity` son las unidades en la moneda de la cuenta. Va solo, y siempre, cuando la cuenta tiene una moneda distinta de la de la transacción.
- Una transacción `posted` necesita moneda y al menos dos líneas.

Postgres comprueba estas reglas al hacer COMMIT, con triggers de restricción diferidos. Así la cabecera y las líneas se pueden insertar en cualquier orden dentro de la misma transacción de base. `synchronize` no crea triggers, por eso los instala [src/lines/balance.guard.ts](src/lines/balance.guard.ts) cada vez que arranca la app.

## Requisitos

- Node.js 20 o superior (en esta máquina hay Node 24)
- npm
- PostgreSQL local escuchando en el puerto 5432

## Crear la base

Hace falta un rol de Postgres y una base llamada `finanzasnomada`. En esta máquina el servicio está activo, pero el usuario del sistema no tiene rol y `sudo` pide contraseña, así que la base no se pudo crear desde aquí.

Con un usuario que sí pueda administrar Postgres (cambia el rol y la clave; la de abajo es un marcador, no una clave real):

```bash
sudo -u postgres psql -d postgres -c "CREATE USER finanzas WITH PASSWORD 'pon-aqui-una-clave';"
sudo -u postgres psql -d postgres -c "CREATE DATABASE finanzasnomada OWNER finanzas;"
```

Si prefieres entrar con el superusuario `postgres`, usa ese nombre en `DB_USER` y su clave en `DB_PASSWORD`. La app se conecta por TCP a `127.0.0.1`, así que hace falta una clave: el acceso local por socket no vale para este proceso.

## Configuración

```bash
cp .env.example .env
```

Edita `.env`. Las variables son `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME`. `.env` está en `.gitignore`. No dejes una clave real en el repositorio.

En esta copia de trabajo ya hay un `.env` con los mismos placeholders y la clave vacía.

## Instalar y arrancar

```bash
npm install
npm run start:dev
```

`start:dev` fija `NODE_ENV=development`. Solo en ese modo TypeORM crea y actualiza el esquema (`synchronize`). `npm run start:prod` deja `synchronize` apagado.

Al arrancar, si no existe la moneda `USD`, se inserta con `is_presentation` en verdadero.

La página estática está en [http://localhost:3000](http://localhost:3000). Tiene un botón que llama a `GET /health` y muestra la respuesta. El mismo dato se puede ver con:

```bash
curl -s http://localhost:3000/health
```

Una respuesta sana se ve así: `{ "ok": true, "database": "finanzasnomada" }`.

El puerto se cambia con `PORT` en `.env`.

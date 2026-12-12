# Finanzas Nómada — backend

App de finanzas personales de Alvaro, que reemplaza su spreadsheet de flujo de caja. Contabilidad de partida doble sobre PostgreSQL, multimoneda, con USD como moneda de presentación.

## Antes de diseñar o cambiar el modelo

Lee los dos archivos de abajo. Las instrucciones son los requerimientos y las decisiones dicen lo que ya se resolvió. Si un cambio contradice una decisión, dilo antes de hacerlo. Si toma una decisión nueva, agrégala a `docs/decisiones.md`.

@docs/instrucciones-iniciales.md
@docs/decisiones.md

## Cómo trabajar aquí

- Arranque, base de datos y `.env`: ver [README.md](README.md). En desarrollo se corre con `npm run start:dev`, y suele estar ya corriendo en el puerto 3000.
- `synchronize` está activo solo en desarrollo. Lo que TypeORM no crea (triggers, funciones) se instala al arrancar desde un `OnModuleInit` idempotente, como `src/lines/balance.guard.ts`.
- `personal_usage/` guarda datos personales reales (el spreadsheet de origen, entre otros) y está en `.gitignore`. Pon ahí cualquier archivo con datos reales; no lo versiones ni lo copies a otro sitio.
- Conversación, comentarios y documentación en español. Cuando aparezca un término contable, pon su nombre en inglés entre paréntesis la primera vez, por ejemplo cuentas por cobrar (accounts receivable).
- Referencia de conceptos: el curso "Contabilidad para Tess" (otro proyecto de Alvaro, en Notion) explica partida doble, conciliación, matching y linking. Finanzas Nómada es personal: no copies de ahí ingreso diferido, impuestos de venta ni tipos de transacción fijos.

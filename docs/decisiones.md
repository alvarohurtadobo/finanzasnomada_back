# Decisiones

Registro de decisiones de diseño, la más nueva arriba. Cada una dice qué se decidió, por qué y a qué punto de las [instrucciones iniciales](instrucciones-iniciales.md) responde. Lo que sigue en discusión va en "Abiertas".

## Tomadas

### 2026-12-31 · Tasas de cambio
- `rate_to_usd` es cuántos USD vale 1 unidad de la moneda. USD, la moneda de presentación, siempre vale 1 y no se registran tasas para ella. Responde al punto 1.

### 2026-12-27 · CRUD simple de transacciones
- El CRUD de `/transactions` maneja solo transacciones `posted` y guarda cabecera y líneas juntas. Editar reemplaza el asiento completo (`PUT`).
- Una cuenta con movimientos no puede cambiar de moneda, para que el `quantity` de sus líneas siga siendo válido. Responde a los puntos 1 y 5.

### 2026-12-12 · Partida doble con lado explícito y cuadre en la moneda de la transacción
- Cada línea tiene `side` (`debit`/`credit`) y `amount` positivo. Responde al punto 6: el signo sale del lado, no de un negativo manual.
- `amount` está en la moneda de la transacción y débitos y créditos cuadran en esa moneda. `quantity` son las unidades en la moneda de la cuenta, cuando difiere (por ejemplo 0.001 BTC comprados con 100 USD). Es el modelo de Beancount (costo y peso de la línea). Responde a los puntos 1 y 5.
- Postgres lo comprueba al COMMIT con triggers diferidos (`src/lines/balance.guard.ts`).

### 2026-11-28 · Base inicial (sesión anterior)
- NestJS + TypeORM + PostgreSQL. USD como moneda de presentación. Importes siempre positivos.
- Gastos previstos como `transactions` con estado `pending`; no hay tabla `commitments`.

## Abiertas

Preguntas planteadas a Alvaro el 2026-12-12, pendientes de respuesta. Ver la conversación de conceptos contables; cuando se respondan, pasan a "Tomadas".

1. **Monedas (punto 1).** ¿Cuáles son las tres o más? Hoy el seed trae USD, EUR, BTC y USDT. ¿Falta BOB?
2. **Tarjeta de crédito (punto 2).** Propuesta: la tarjeta es una cuenta de pasivo (liability); el gasto se registra en la fecha de compra y el pago de la tarjeta es una transferencia banco → tarjeta. Así no hacen falta dos fechas por transacción. ¿De acuerdo?
3. **Dinero de mamá (punto 3).** ¿Lo guardas mezclado en tus cuentas o en una caja aparte? ¿Puede haber otras personas además de ella?
4. **Préstamos a amigos (punto 4).** Cuando uno no se cobra, ¿lo pasamos a gasto (castigo, write-off) o lo dejas abierto?
5. **Venta de inversiones (punto 5).** ¿Qué lote se vende primero: el más antiguo (FIFO), uno que eliges tú (identificación específica) o el costo promedio?
6. **Gastos programados (punto B).** Propuesta: una plantilla recurrente que genera ocurrencias `pending`; al registrar el gasto real, se empareja (matching) con la ocurrencia en vez de crear otro. ¿Confirmas tú cada emparejamiento o la app lo sugiere?
7. **Etiquetas (punto 7).** ¿Van por transacción o por línea? Por línea permite que solo una parte de una compra cuente para el viaje.
8. **Caja chica (punto A).** Propuesta: renombrarla "Faltantes y sobrantes de caja" (cash over and short) y unirla con la cuenta "Error" del catálogo actual.

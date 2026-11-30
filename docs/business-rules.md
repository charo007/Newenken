# Reglas de negocio

Cómo funciona el negocio dentro del sistema. Son las reglas acordadas a partir del Excel original y de las definiciones del proyecto. Lo que todavía no está cerrado figura en [Pendientes de definir](#pendientes-de-definir).

## Glosario

El código usa nombres en inglés y el negocio habla en español. Esta tabla une ambos mundos.

| Concepto | En el código |
|---|---|
| Producto | `Product` |
| Categoría (tipo de producto) | `Category` |
| Mix | `Product` con `type = MIX` |
| Compra al proveedor | `Purchase` |
| Compra extra (bolsas, etc.) | `ExtraPurchase` |
| Insumo (bolsa) | `Supply` |
| Cliente | `Customer` |
| Pedido | `CustomerOrder` |
| Seña / pago | `Payment` |
| Movimiento de stock | `StockMovement` |
| Kilo / medio / cuarto | `KILO` / `HALF` / `QUARTER` |
| Costo | `cost`: lo que cuesta el producto, ya con envío y extras repartidos |
| Margen | `kiloMargin`, `halfMargin`, `quarterMargin`, `unitMargin` |

## Productos y categorías

- Los productos se agrupan por categoría (frutos secos y frutas deshidratadas, harinas, semillas, cereales, granolas y avenas, legumbres, almacén y repostería, mixes).
- Un producto se mide **por peso** (`WEIGHT`, se vende en kilo, medio o cuarto) o **por unidad** (`UNIT`, por ejemplo un frasco de miel).
- Cada producto guarda su **costo vigente**: por kilo si es por peso, por unidad si es por unidad.
- El costo vigente es el **de la última compra**, ya con el envío y los extras repartidos. También se puede editar a mano desde la página de Productos (en la interfaz se llama **precio de lista**): de a uno con el botón ✎, o todos juntos con **Editar precios de lista**, que guarda solo los que cambiaron.
- El precio de lista de un **mix** no se puede editar: siempre es el promedio de sus ingredientes.

## Cálculo del precio de venta

Los precios **no se guardan**: se calculan cada vez a partir del costo, el margen y la bolsa.

```
kilo    = costo × (1 + margen kilo)
medio   = costo × (1 + margen medio)   ÷ 2
cuarto  = costo × (1 + margen cuarto)  ÷ 4
unidad  = costo × (1 + margen unidad)

a cada precio se le suma el costo de la bolsa (si el producto lleva bolsa)
y el resultado se redondea (ver abajo)
```

**Redondeo**, en dos pasos:
1. Hacia arriba, al múltiplo de `Settings.roundTo` (hoy $10).
2. A la centena: si lo que pasa de la centena es **menos de $50 baja**, si es **más de $50 sube** y si es **$50 justo queda igual**. Los precios menores a $100 no se tocan.

Ejemplos: $7.565 → $7.570 → **$7.600** · $5.021 → $5.030 → **$5.000** · $14.450 → **$14.450**.

Valores iniciales de los márgenes generales (`Settings`): **kilo 30 %, medio 40 %, cuarto 45 %, unidad 30 %**. Los márgenes del medio y el cuarto son mayores porque fraccionar lleva trabajo.

**Márgenes por producto:** cualquier producto (también los mixes) puede tener sus propios márgenes, cada presentación por separado. Se editan con el botón **%** de la fila, que abre los márgenes de kilo, medio y cuarto (o de unidad) debajo de cada columna:
- Un margen **vacío** usa el general (el placeholder muestra cuál es). "Usar el general" vacía todos.
- Un margen **escrito** queda fijo para ese producto, aunque sea igual al general: si después cambia el general, este no se mueve.
- Mientras se escribe se ve el precio de venta que quedaría, calculado por la API con las mismas reglas que el catálogo. No se guarda nada hasta apretar Guardar.
- En la tabla, cada precio con margen propio muestra su porcentaje debajo.

**La bolsa:** su costo es el de los insumos marcados para sumarse al precio (ver [Compra extra](#compra-extra)). Es el mismo en kilo, medio y cuarto. Los productos con `usesBag = false` no la suman.

**Ejemplo** (nuez mariposa, costo $20.400 por kilo, bolsa $170, antes de redondear):

| Presentación | Cuenta | Precio |
|---|---|---|
| Kilo | 20.400 × 1,30 + 170 | $26.690 |
| Medio | 20.400 × 1,40 ÷ 2 + 170 | $14.450 |
| Cuarto | 20.400 × 1,45 ÷ 4 + 170 | $7.565 |

## Mixes

- Un mix es un producto compuesto por varios ingredientes (otros productos).
- **El mix se prepara en el momento del pedido** y las partes son **iguales**: un mix de 1 kg con 5 ingredientes usa 200 g de cada uno. Uno de 500 g usa 100 g de cada uno.
- El **costo del mix** es el promedio de los costos de sus ingredientes. Se actualiza solo cuando cambia el costo de alguno.
- Al finalizar un pedido, el sistema descuenta el stock **de cada ingrediente**, no del mix.
- Un mix se puede vender solo si **cada ingrediente tiene stock suficiente** para su parte.
- **Mix personalizado:** se arma en el momento, eligiendo los ingredientes para ese pedido. Se guarda como un mix con `isCustom = true`.

**Ejemplo:** ingredientes con costos de $30.000, $20.400, $24.000, $45.000 y $3.975 por kilo. El costo del mix es 123.375 ÷ 5 = **$24.675**. Su precio por kilo es 24.675 × 1,30 + 170 = **$32.247,50**.

## Compras al proveedor

1. Se arma una compra en estado **borrador** (`DRAFT`): productos, cantidades y costo base de cada uno.
2. Se cargan, si corresponde, el **envío** y los **gastos extras** de esa compra.
3. El total de la compra es: productos + envío + gastos extras.
4. Al **confirmar** (`CONFIRMED`), el sistema:
   - reparte el envío y los extras entre los productos de esa compra, **proporcionalmente a su valor**;
   - guarda el costo efectivo de cada producto;
   - actualiza el costo vigente de cada producto con ese costo efectivo;
   - suma las cantidades al stock (movimientos de tipo `PURCHASE`).

**Cómo se reparte el envío.** Todos los productos de esa compra suben el **mismo porcentaje**: (envío + extras) ÷ valor de los productos. Ningún producto queda cargado de más; los productos que no se compraron ese día no cambian.

**Ejemplo:**

| Producto | Cantidad | Costo base | Valor |
|---|---|---|---|
| Almendras | 10 kg | $30.000 | $300.000 |
| Maní | 20 kg | $4.000 | $80.000 |
| **Total productos** | | | **$380.000** |

Envío y extras: $38.000. Recargo: 38.000 ÷ 380.000 = **10 %**. Costos efectivos: almendras **$33.000**, maní **$4.400**.

## Compra extra

Solapa para registrar lo que se compra **aparte** de la mercadería, como las bolsas.

- Se carga el concepto, el **precio total** y, si es por unidades, la **cantidad**.
- El costo por unidad es `total ÷ cantidad`. Ejemplo: $17.000 por 100 bolsas = **$170 por bolsa**.
- Si la casilla "sumar al precio de cada producto" está marcada, ese costo unitario se suma al precio de cada producto vendido (ver [Cálculo del precio](#cálculo-del-precio-de-venta)).
- Si se compra otra tanda a otro precio, se usa el costo de la **última compra**.
- Una compra extra **sin cantidad** (un flete suelto, por ejemplo) cuenta solo como gasto: aparece en las estadísticas pero no modifica los precios.

## Stock

- El stock de un producto es la **suma de sus movimientos** (`StockMovement`): positivos al entrar, negativos al salir.
- Tipos de movimiento: `PURCHASE` (compra), `SALE` (venta), `RETURN` (devolución al editar o cancelar un pedido), `ADJUSTMENT` (ajuste manual) y `WASTE` (merma).
- Los productos por peso se miden en **gramos**; los productos por unidad, en unidades.
- El stock **se descuenta al finalizar el pedido**, no al entregarlo. Una vez armado, esa mercadería ya no está disponible para otro pedido.
- La pantalla de stock muestra **solo los productos que tienen stock**.
- Cada producto puede tener un stock mínimo (`minStock`) para avisar cuando se está acabando.

## Pedidos

**Estados del pedido** (`OrderStatus`):

```mermaid
stateDiagram-v2
  [*] --> OPEN : crear pedido con el nombre del cliente
  OPEN --> FINALIZED : finalizar (descuenta el stock)
  FINALIZED --> OPEN : editar (devuelve el stock)
  OPEN --> CANCELED : cancelar
  FINALIZED --> CANCELED : cancelar (devuelve el stock)
```

- **Armar el pedido (`OPEN`):** se elige el cliente y se suman productos con los botones +/−, por **kilo, medio o cuarto** (o por unidad). Abajo se va armando el ticket con el listado y los precios.
- **Finalizar (`FINALIZED`):** cierra el pedido, descuenta el stock y guarda el total. A cada ítem le guarda el **precio y el costo del momento**, así que un cambio posterior de costos o márgenes no lo modifica.
- **Editar:** reabre el pedido, devuelve el stock y permite modificarlo; hay que volver a finalizarlo.
- **Cancelar:** devuelve el stock.
- **Ticket:** se puede descargar como **imagen PNG**.

**Entrega y pago son independientes.** Muchas veces se paga antes de entregar, o al revés.

- **Entrega:** se registra con la fecha de entrega (`deliveredAt`).
- **Pagos:** un pedido tiene una lista de pagos (`Payment`). Una **seña** es un pago parcial. El sistema muestra *Pagado $X · Falta $Y*, donde `Falta = total − suma de pagos`.

## Estadísticas

Definición inicial (a validar cuando se construya la pantalla):

| Indicador | Cómo se calcula |
|---|---|
| Gastado en compras | Compras confirmadas (productos + envío + extras) + compras extra |
| Ventas | Suma del total de los pedidos finalizados |
| Cobrado | Suma de todos los pagos |
| Pendiente de cobro | Ventas − cobrado |
| Ganancia estimada | Suma de (precio − costo) × cantidad de cada ítem vendido |

El costo de cada ítem es el de su presentación: `costo × fracción + bolsa` (la fracción es 1, ½ o ¼). Como el costo efectivo ya incluye envío y extras, la ganancia estimada los contempla.

## Catálogo compartible

Las tablas de productos con stock están pensadas para compartirse con los clientes: buen diseño, filtro por categoría y opción de ocultar lo que no tiene stock. Se exportan como imagen y, desde el celular, se pueden compartir directo por WhatsApp.

## Pendientes de definir

- **Estadísticas:** confirmar las definiciones de arriba, en particular si la ganancia se muestra "estimada" (lo vendido) o "realizada" (lo cobrado).
- **Productos por unidad:** definir su margen y si llevan bolsa, producto por producto.

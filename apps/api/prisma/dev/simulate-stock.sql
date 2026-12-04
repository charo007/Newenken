-- Stock simulado para probar la pestaña "Stock y compras". SOLO PARA DESARROLLO.
--
-- Carga un ajuste de stock (movimiento ADJUSTMENT) por producto con una cantidad al azar:
--   - por peso: de 250 g a 10 kg, en pasos de 250 g;
--   - por unidad: de 1 a 12 unidades;
--   - más o menos 1 de cada 4 productos queda en 0, para ver el rojo.
-- Los mixes no llevan stock propio (se descuenta de sus ingredientes), así que no se tocan.
--
-- Se puede correr las veces que quieras: primero borra la simulación anterior
-- (los movimientos con la nota 'Stock simulado') y no toca ningún otro movimiento.
--
-- Cómo correrlo, desde la raíz del repositorio y con la base levantada:
--   docker compose exec -T db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' < apps/api/prisma/dev/simulate-stock.sql
--
-- Para dejar todo en 0 otra vez, correr solo el DELETE de abajo.

DELETE FROM `StockMovement` WHERE `note` = 'Stock simulado';

-- Primero se sortea en una tabla temporal: así RAND() se calcula una sola vez por producto.
CREATE TEMPORARY TABLE `simulated_stock` AS
SELECT
  `id` AS `productId`,
  CASE
    WHEN RAND() < 0.25 THEN 0
    WHEN `measure` = 'WEIGHT' THEN (FLOOR(RAND() * 40) + 1) * 250
    ELSE FLOOR(RAND() * 12) + 1
  END AS `quantity`
FROM `Product`
WHERE `active` = TRUE AND `isCustom` = FALSE AND `type` = 'SIMPLE';

-- Los que salieron en 0 no necesitan movimiento: sin movimientos, el stock ya es 0.
INSERT INTO `StockMovement` (`productId`, `type`, `quantity`, `note`)
SELECT `productId`, 'ADJUSTMENT', `quantity`, 'Stock simulado'
FROM `simulated_stock`
WHERE `quantity` > 0;

SELECT
  COUNT(*) AS `productos`,
  SUM(`quantity` > 0) AS `con_stock`,
  SUM(`quantity` = 0) AS `en_cero`
FROM `simulated_stock`;

DROP TEMPORARY TABLE `simulated_stock`;

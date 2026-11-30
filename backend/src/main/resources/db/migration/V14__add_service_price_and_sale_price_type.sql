-- V14: precio service para aceites a tambor y tarifa usada en el detalle de venta.
-- list_price sigue representando el precio particular. service_price es opcional y solo
-- aplica a la categoría 'Aceite Tambor'; en sale_details se guarda la tarifa usada.

ALTER TABLE products
    ADD COLUMN service_price NUMERIC(10, 2);

ALTER TABLE products
    ADD CONSTRAINT chk_products_service_price
        CHECK (service_price IS NULL OR service_price >= 0);

ALTER TABLE sale_details
    ADD COLUMN price_type VARCHAR(20);

ALTER TABLE sale_details
    ADD CONSTRAINT chk_sale_details_price_type
        CHECK (price_type IS NULL OR price_type IN ('PARTICULAR', 'SERVICE'));

-- Precios vigentes informados para los tambores.
-- El 20W50 se vende siempre suelto: no tiene precio service.
UPDATE products
SET list_price = 8500.00, service_price = NULL
WHERE name = 'ACEITE 20W50 X205 L'
  AND category_id = (SELECT id FROM categories WHERE name = 'Aceite Tambor');

UPDATE products
SET list_price = 17000.00, service_price = 15000.00
WHERE name = 'ACEITE TAMBOR 0W20'
  AND category_id = (SELECT id FROM categories WHERE name = 'Aceite Tambor');

UPDATE products
SET list_price = 12000.00, service_price = 9000.00
WHERE name = 'BLEND 10W40 TAMBOR'
  AND category_id = (SELECT id FROM categories WHERE name = 'Aceite Tambor');

UPDATE products
SET list_price = 8500.00, service_price = 7000.00
WHERE name = 'ALL FLEET 15W40 TAMBOR'
  AND category_id = (SELECT id FROM categories WHERE name = 'Aceite Tambor');

-- Producto '10w40' cargado manualmente desde la UI: ya tiene el particular correcto.
UPDATE products
SET service_price = 9000.00
WHERE name = '10w40'
  AND category_id = (SELECT id FROM categories WHERE name = 'Aceite Tambor');

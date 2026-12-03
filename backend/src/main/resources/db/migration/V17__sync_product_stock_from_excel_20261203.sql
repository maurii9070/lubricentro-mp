-- V17: sincroniza stock, depósito, precios y categorías desde
-- 'STOCK MP ESCRITORIO actualiz.xlsx' (hojas STOCK MP y ACIETES).
-- Generado por scripts/excel_to_sql.py.
--
-- Solo actualiza datos. No crea ni elimina productos, no renombra kits
-- y no modifica la descripción de los componentes de los kits.
-- Cambios incluidos: 66.

CREATE TEMP TABLE stock_sync_expected (
    code VARCHAR(50),
    name VARCHAR(200),
    brand VARCHAR(100),
    category_name VARCHAR(100) NOT NULL,
    local_stock INTEGER NOT NULL,
    warehouse_stock INTEGER NOT NULL,
    list_price NUMERIC(10, 2) NOT NULL
) ON COMMIT DROP;

INSERT INTO stock_sync_expected (code, name, brand, category_name, local_stock, warehouse_stock, list_price)
VALUES
    ('FAP-2219', NULL, NULL, 'Filtro de Aire', 3, 6, 10609.90),
    ('FAP-2827', NULL, NULL, 'Filtro de Aire', 3, 0, 8008.78),
    ('FAP-4033', NULL, NULL, 'Filtro de Aire', 4, 0, 11431.30),
    ('FAP-4045', NULL, NULL, 'Filtro de Aire', 0, 0, 0.00),
    ('FAP-4054', NULL, NULL, 'Filtro de Aire', 3, 0, 13690.21),
    ('FAP-4054/2', NULL, NULL, 'Filtro de Aire', 2, 3, 13815.62),
    ('FAP-4873', NULL, NULL, 'Filtro de Aire', 7, 0, 10609.90),
    ('FAP-4878/1', NULL, NULL, 'Filtro de Aire', 3, 0, 13238.17),
    ('FAP-7007', NULL, NULL, 'Filtro de Aire', 3, 6, 12663.46),
    ('FAP-9003', NULL, NULL, 'Filtro de Aire', 3, 7, 11636.67),
    ('FAP-9121', NULL, NULL, 'Filtro de Aire', 1, 4, 13349.94),
    ('FAP-9273', NULL, NULL, 'Filtro de Aire', 1, 0, 13005.69),
    ('FAP-9286', NULL, NULL, 'Filtro de Aire', 1, 0, 16530.91),
    ('FAP-9296', NULL, NULL, 'Filtro de Aire', 2, 0, 15743.71),
    ('FAP-9299', NULL, NULL, 'Filtro de Aire', 2, 13, 15743.71),
    ('AKX-1397', NULL, NULL, 'Filtro de Habitáculo', 2, 4, 13347.96),
    ('AKX-1399', NULL, NULL, 'Filtro de Habitáculo', 0, 3, 9582.07),
    ('AKX-1444-2', NULL, NULL, 'Filtro de Habitáculo', 2, 3, 15230.36),
    ('AKX-1446', NULL, NULL, 'Filtro de Habitáculo', 1, 13, 12002.87),
    ('AKX-35112', NULL, NULL, 'Filtro de Habitáculo', 2, 18, 10267.67),
    ('AKX-35163', NULL, NULL, 'Filtro de Habitáculo', 1, 16, 9240.88),
    ('AKX-35323', NULL, NULL, 'Filtro de Habitáculo', 3, 13, 13392.00),
    ('AKX-35347F', NULL, NULL, 'Filtro de Habitáculo', 1, 6, 10609.90),
    ('JFC-383', NULL, NULL, 'Filtro de Combustible', 1, 0, 17112.77),
    ('FCI-1600', NULL, NULL, 'Filtro de Combustible', 6, 3, 11978.92),
    ('FCI-1610', NULL, NULL, 'Filtro de Combustible', 1, 0, 8157.08),
    ('FCI-1630', NULL, NULL, 'Filtro de Combustible', 4, 10, 8898.62),
    ('FCI-1694', NULL, NULL, 'Filtro de Combustible', 4, 19, 11430.72),
    ('FCC-2160 TC', NULL, NULL, 'Filtro de Combustible', 3, 0, 8638.34),
    ('WO-120', NULL, NULL, 'Filtro de Aceite', 4, 0, 8556.38),
    ('WO-152', NULL, NULL, 'Filtro de Aceite', 10, 0, 12674.84),
    ('WO-156', NULL, NULL, 'Filtro de Aceite', 0, 0, 11431.30),
    ('WO-200', NULL, NULL, 'Filtro de Aceite', 1, 0, 8556.38),
    ('WO-340', NULL, NULL, 'Filtro de Aceite', 4, 5, 9891.18),
    ('WOE-110', NULL, NULL, 'Filtro de Aceite', 3, 0, 12577.86),
    ('WOE-610', NULL, NULL, 'Filtro de Aceite', 1, 0, 12355.39),
    ('WOE-710', NULL, NULL, 'Filtro de Aceite', 7, 0, 8898.62),
    ('WOE-912', NULL, NULL, 'Filtro de Aceite', 6, 0, 15401.48),
    ('JFC-217', NULL, NULL, 'Filtro de Aceite', 1, 0, 81007.52),
    ('AS-2007', NULL, NULL, 'Lámparas', 25, 0, 2718.14),
    ('AS-2111', NULL, NULL, 'Lámparas', 3, 0, 1111.10),
    ('AS-2346', NULL, NULL, 'Lámparas', 16, 0, 706.75),
    ('AS-2802', NULL, NULL, 'Lámparas', 13, 0, 1646.78),
    ('AH-2507', NULL, NULL, 'Lámparas', 18, 0, 10558.08),
    ('AH-2550', NULL, NULL, 'Lámparas', 6, 0, 13588.99),
    (NULL, 'KIT HILUX 2016 (AKX-1967, JFA-0282, JFC-207/3, JFO-0211)', 'WEGA', 'Kits de Filtros', 0, 0, 68726.30),
    (NULL, 'KIT AMAROK 2,0 2016 (AKX-1140/C, FAP-4046/1, FCD-0922, WOE-680)', 'WEGA', 'Kits de Filtros', 3, 0, 147511.94),
    (NULL, 'KIT TORO RENEGADE (JFA-0998 / WOE-912 / FCI-1661 / AKX-2108)', 'WEGA', 'Kits de Filtros', 1, 0, 54803.59),
    (NULL, 'SELENIA 4L 0W20', 'PETRONAS', 'Aceite Envasado', 1, 0, 130000.00),
    (NULL, 'ACEITE TAMBOR 0W20', 'VALVOLINE', 'Aceite Tambor', 0, 0, 17000.00),
    (NULL, 'DEX/MERC ATF X946', 'VALVOLINE', 'Aceite Envasado', 0, 0, 25000.00),
    (NULL, 'REFRIGERANTE FUCSIA X1 LT', 'YPF', 'Accesorios', 4, 0, 18000.00),
    (NULL, 'ROD 2T 100CC', 'YPF', 'Aceite Envasado', 2, 0, 3000.00),
    (NULL, 'PERFUMES PINITOS', 'WALKER', 'Accesorios', 11, 0, 3000.00),
    (NULL, 'SELLA DE RADI X250CC', 'WURTH', 'Accesorios', 12, 0, 14000.00),
    (NULL, 'LIMPIA RADIA X 250 CC', 'WURTH', 'Accesorios', 14, 0, 10000.00),
    (NULL, 'SILICONA ALTA TEMP', 'WURTH', 'Accesorios', 1, 0, 19000.00),
    (NULL, 'GOTITA 2GS', 'WURTH', 'Accesorios', 7, 0, 1200.00),
    (NULL, '9000 5W40 X4L', 'TOTAL', 'Aceite Envasado', 5, 0, 110000.00),
    (NULL, '7000 10W40 X4L', 'TOTAL', 'Aceite Envasado', 4, 0, 65000.00),
    (NULL, 'ACEITE GULF 5W30', 'GULF', 'Aceite Envasado', 5, 0, 85000.00),
    (NULL, 'ACEITE GULF 10W40', 'GULF', 'Aceite Envasado', 0, 0, 60000.00),
    (NULL, 'ACEITE GULF 5W40', 'GULF', 'Aceite Envasado', 5, 0, 80000.00),
    (NULL, 'ACEITE GULF 15W40', 'GULF', 'Aceite Envasado', 2, 0, 45000.00),
    (NULL, 'MOTORKRAF 10W40', 'MOTORCRAFT', 'Aceite Envasado', 0, 0, 55000.00),
    (NULL, 'MOTORKRAF 5W30', 'MOTORCRAFT', 'Aceite Envasado', 0, 0, 85000.00);

UPDATE products p
SET local_stock = e.local_stock,
    warehouse_stock = e.warehouse_stock,
    list_price = e.list_price,
    category_id = c.id
FROM stock_sync_expected e
JOIN categories c ON c.name = e.category_name
WHERE (e.code IS NOT NULL AND p.code = e.code)
   OR (e.code IS NULL AND p.name = e.name AND p.brand IS NOT DISTINCT FROM e.brand);

DO $$
DECLARE
    expected_count INTEGER;
    matched_count INTEGER;
    mismatch_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO expected_count FROM stock_sync_expected;

    SELECT COUNT(*) INTO matched_count
    FROM stock_sync_expected e
    JOIN products p
      ON (e.code IS NOT NULL AND p.code = e.code)
      OR (e.code IS NULL AND p.name = e.name AND p.brand IS NOT DISTINCT FROM e.brand);

    IF matched_count <> expected_count THEN
        RAISE EXCEPTION 'Sincronización de stock: se esperaban % productos y se encontraron %', expected_count, matched_count;
    END IF;

    SELECT COUNT(*) INTO mismatch_count
    FROM stock_sync_expected e
    JOIN products p
      ON (e.code IS NOT NULL AND p.code = e.code)
      OR (e.code IS NULL AND p.name = e.name AND p.brand IS NOT DISTINCT FROM e.brand)
    JOIN categories c ON c.name = e.category_name
    WHERE p.local_stock <> e.local_stock
       OR p.warehouse_stock <> e.warehouse_stock
       OR p.list_price <> e.list_price
       OR p.category_id <> c.id;

    IF mismatch_count > 0 THEN
        RAISE EXCEPTION 'Sincronización de stock: % productos no quedaron con los valores esperados', mismatch_count;
    END IF;
END $$;

DROP TABLE stock_sync_expected;

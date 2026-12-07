-- V19: agrega `sort_order` y carga el orden físico de la hoja 'STOCK MP'
-- de 'STOCK MP ESCRITORIO actualiz.xlsx'.
--
-- Solo se ordenan los productos de la primera hoja: filtros, lámparas y kits,
-- respetando el orden exacto de las filas del Excel. El resto de las
-- categorías queda con `sort_order` en NULL y se ordena por nombre.
-- Generado por scripts/generate_shelf_order.py. No editar a mano.

ALTER TABLE products ADD COLUMN sort_order INTEGER;

CREATE TEMP TABLE shelf_order_expected (
    code VARCHAR(50),
    name VARCHAR(200),
    brand VARCHAR(100),
    sort_order INTEGER NOT NULL
) ON COMMIT DROP;

INSERT INTO shelf_order_expected (code, name, brand, sort_order)
VALUES
    ('JFA-0131', NULL, NULL, 10),
    ('JFA-0134', NULL, NULL, 20),
    ('JFA-0249', NULL, NULL, 30),
    ('JFA-0285', NULL, NULL, 40),
    ('JFA-0602', NULL, NULL, 50),
    ('JFA-0H26', NULL, NULL, 60),
    ('JFA-0G03', NULL, NULL, 70),
    ('WR-150', NULL, NULL, 80),
    ('WR-191', NULL, NULL, 90),
    ('WR-192', NULL, NULL, 100),
    ('WR-198', NULL, NULL, 110),
    ('WR-245', NULL, NULL, 120),
    ('WR-275', NULL, NULL, 130),
    ('FAP-2219', NULL, NULL, 140),
    ('FAP-2802', NULL, NULL, 150),
    ('FAP-2822', NULL, NULL, 160),
    ('FAP-2827', NULL, NULL, 170),
    ('FAP-2829', NULL, NULL, 180),
    ('FAP-2831', NULL, NULL, 190),
    ('FAP-2832', NULL, NULL, 200),
    ('FAP-2835', NULL, NULL, 210),
    ('FAP-2840', NULL, NULL, 220),
    ('FAP-3233', NULL, NULL, 230),
    ('FAP-3269', NULL, NULL, 240),
    ('FAP-3270', NULL, NULL, 250),
    ('FAP-3281', NULL, NULL, 260),
    ('FAP-3285', NULL, NULL, 270),
    ('FAP-3286', NULL, NULL, 280),
    ('FAP-3287', NULL, NULL, 290),
    ('FAP-3288', NULL, NULL, 300),
    ('FAP-3289', NULL, NULL, 310),
    ('FAP-3599', NULL, NULL, 320),
    ('FAP-3602', NULL, NULL, 330),
    ('FAP-4033', NULL, NULL, 340),
    ('FAP-4041', NULL, NULL, 350),
    ('FAP-4042', NULL, NULL, 360),
    ('FAP-4043', NULL, NULL, 370),
    ('FAP-4045', NULL, NULL, 380),
    ('FAP-4045/1', NULL, NULL, 390),
    ('FAP-4054', NULL, NULL, 400),
    ('FAP-4054/2', NULL, NULL, 410),
    ('FAP-4055', NULL, NULL, 420),
    ('FAP-4811', NULL, NULL, 430),
    ('FAP-4872', NULL, NULL, 440),
    ('FAP-4872/1', NULL, NULL, 450),
    ('FAP-4873', NULL, NULL, 460),
    ('FAP-4878/1', NULL, NULL, 470),
    ('FAP-4892', NULL, NULL, 480),
    ('FAP-4895', NULL, NULL, 490),
    ('FAP-6000', NULL, NULL, 500),
    ('FAP-6012', NULL, NULL, 510),
    ('FAP-6013', NULL, NULL, 520),
    ('FAP-7007', NULL, NULL, 530),
    ('FAP-7019', NULL, NULL, 540),
    ('FAP-8001/1', NULL, NULL, 550),
    ('FAP-9003', NULL, NULL, 560),
    ('FAP-9013', NULL, NULL, 570),
    ('FAP-9054', NULL, NULL, 580),
    ('FAP-9121', NULL, NULL, 590),
    ('FAP-9273', NULL, NULL, 600),
    ('FAP-9283', NULL, NULL, 610),
    ('FAP-9286', NULL, NULL, 620),
    ('FAP-9295', NULL, NULL, 630),
    ('FAP-9296', NULL, NULL, 640),
    ('FAP-9299', NULL, NULL, 650),
    ('AKX-1129F', NULL, NULL, 660),
    ('AKX-1140/C', NULL, NULL, 670),
    ('AKX-1393', NULL, NULL, 680),
    ('AKX-1396', NULL, NULL, 690),
    ('AKX-1397', NULL, NULL, 700),
    ('AKX-1399', NULL, NULL, 710),
    ('AK-1430', NULL, NULL, 720),
    ('AKX-1444-2', NULL, NULL, 730),
    ('AKX-1445-2', NULL, NULL, 740),
    ('AKX-1446', NULL, NULL, 750),
    ('AKX-1452-2', NULL, NULL, 760),
    ('AKX-1925', NULL, NULL, 770),
    ('AKX-1944', NULL, NULL, 780),
    ('AKX-1956', NULL, NULL, 790),
    ('AKX-1993', NULL, NULL, 800),
    ('AKX-2108', NULL, NULL, 810),
    ('AKX-2161', NULL, NULL, 820),
    ('AKX-3534', NULL, NULL, 830),
    ('AKX-3536', NULL, NULL, 840),
    ('AKX-3594F', NULL, NULL, 850),
    ('AKX-35112', NULL, NULL, 860),
    ('AKX-35163', NULL, NULL, 870),
    ('AKX-35157', NULL, NULL, 880),
    ('AKX-35174', NULL, NULL, 890),
    ('AKX-35177', NULL, NULL, 900),
    ('AKX-35321', NULL, NULL, 910),
    ('AKX-35323', NULL, NULL, 920),
    ('AKX-35346F', NULL, NULL, 930),
    ('AKX-35347F', NULL, NULL, 940),
    ('AKX-35723', NULL, NULL, 950),
    ('AKX-35725', NULL, NULL, 960),
    ('JFC-207/2', NULL, NULL, 970),
    ('JFC-207/3', NULL, NULL, 980),
    ('JFC-383', NULL, NULL, 990),
    ('FCD-0110', NULL, NULL, 1000),
    ('FCD-0775', NULL, NULL, 1010),
    ('FCD-0777', NULL, NULL, 1020),
    ('FCD-0771', NULL, NULL, 1030),
    ('FCD-0785', NULL, NULL, 1040),
    ('FCD-0795', NULL, NULL, 1050),
    ('FCD-0812', NULL, NULL, 1060),
    ('FCD-0793', NULL, NULL, 1070),
    ('FCD-0797', NULL, NULL, 1080),
    ('FCD-0916', NULL, NULL, 1090),
    ('FCD-0922', NULL, NULL, 1100),
    ('FCD-2035', NULL, NULL, 1110),
    ('FCD-2058B', NULL, NULL, 1120),
    ('FCD-2173/1', NULL, NULL, 1130),
    ('FCI-1101C', NULL, NULL, 1140),
    ('FCI-1288', NULL, NULL, 1150),
    ('FCI-1300', NULL, NULL, 1160),
    ('FCI-1304', NULL, NULL, 1170),
    ('FCI-1600', NULL, NULL, 1180),
    ('FCI-1610', NULL, NULL, 1190),
    ('FCI-1620', NULL, NULL, 1200),
    ('FCI-1630', NULL, NULL, 1210),
    ('FCI-1650', NULL, NULL, 1220),
    ('FCI-1880', NULL, NULL, 1230),
    ('FCI-1660', NULL, NULL, 1240),
    ('FCI-1661', NULL, NULL, 1250),
    ('FCI-1670', NULL, NULL, 1260),
    ('FCI-1694', NULL, NULL, 1270),
    ('FCI-1695', NULL, NULL, 1280),
    ('FCI-1880/2', NULL, NULL, 1290),
    ('FCC-2160 TC', NULL, NULL, 1300),
    ('WO-120', NULL, NULL, 1310),
    ('WO-121', NULL, NULL, 1320),
    ('WO-130', NULL, NULL, 1330),
    ('WO-138', NULL, NULL, 1340),
    ('WO-139', NULL, NULL, 1350),
    ('WO-150', NULL, NULL, 1360),
    ('WO-152', NULL, NULL, 1370),
    ('WO-156', NULL, NULL, 1380),
    ('WO-160', NULL, NULL, 1390),
    ('WO-180', NULL, NULL, 1400),
    ('WO-200', NULL, NULL, 1410),
    ('WO-205', NULL, NULL, 1420),
    ('WO-215', NULL, NULL, 1430),
    ('WO-280', NULL, NULL, 1440),
    ('WO-340', NULL, NULL, 1450),
    ('WO-342', NULL, NULL, 1460),
    ('WO-346', NULL, NULL, 1470),
    ('WO-370', NULL, NULL, 1480),
    ('WO-390', NULL, NULL, 1490),
    ('WOE-110', NULL, NULL, 1500),
    ('WOE-313', NULL, NULL, 1510),
    ('WOE-506', NULL, NULL, 1520),
    ('WOE-610', NULL, NULL, 1530),
    ('WOE-640', NULL, NULL, 1540),
    ('WOE-710', NULL, NULL, 1550),
    ('WOE-803', NULL, NULL, 1560),
    ('WOE-912', NULL, NULL, 1570),
    ('JFO-0197', NULL, NULL, 1580),
    ('JFO-0209', NULL, NULL, 1590),
    ('JFO-0210', NULL, NULL, 1600),
    ('JFO-0210/1', NULL, NULL, 1610),
    ('JFC-217', NULL, NULL, 1620),
    ('AS-2002', NULL, NULL, 1630),
    ('AS-2007', NULL, NULL, 1640),
    ('AS-2008', NULL, NULL, 1650),
    ('AS-2111', NULL, NULL, 1660),
    ('AS-2346', NULL, NULL, 1670),
    ('AS-2377', NULL, NULL, 1680),
    ('AS-2802', NULL, NULL, 1690),
    ('AH-2502', NULL, NULL, 1700),
    ('AH-2505', NULL, NULL, 1710),
    ('AH-2507', NULL, NULL, 1720),
    ('AH-2550', NULL, NULL, 1730),
    (NULL, 'KIT S10 (AKX1993/FCD-0777/FCD-0777/WOE314/WR295)', 'WEGA', 1740),
    (NULL, 'KIT NISSAN FRONTIER2,3 N (AKX1993/FAP8001/FCD2173-1/WOE506)', 'WEGA', 1750),
    (NULL, 'KIT HILUX 2016 (AKX-1967, JFA-0282, JFC-207/3, JFO-0211)', 'WEGA', 1760),
    (NULL, 'KIT HILUX 2011 (AKX-1965/JFA-0292/2/JFC-207/2/JFO-0211)', 'WEGA', 1770),
    (NULL, 'KIT AMAROK 2,0 2016 (AKX-1140/C, FAP-4046/1, FCD-0922, WOE-680)', 'WEGA', 1780),
    (NULL, 'KIT AMAROK FAP 0919 (AKX-1140/C/FAP-4046/1/FCD-0919/WOE-680)', 'WEGA', 1790),
    (NULL, 'KIT TORO 2,0 2016 (JFA-0998 / WOE-626 / FCD-0793 / AKX-2108)', 'WEGA', 1800),
    (NULL, 'KIT TORO RENEGADE (JFA-0998 / WOE-912 / FCI-1661 / AKX-2108)', 'WEGA', 1810),
    (NULL, 'KIT AMAROK V6 (WOE 681/FAP 4046/1/AKX 1140/C/FCD 0923)', 'WEGA', 1820),
    (NULL, 'KIT RANGER 3,0 (FCD-2061/WOE-130/WR-198)', 'WEGA', 1830),
    (NULL, 'KIT RANGER 2,2 (WR-191/WOE-131/FCD0808/AKX-35177)', 'WEGA', 1840),
    (NULL, 'KIT RANGER RAPTOR2,0 (F8520/WOE131/F0810/A35177)', 'WEGA', 1850),
    (NULL, 'KIT KANGOO 1,5 DCI (FAP-9299/WO-215/FCD-0795/AKX-1944)', 'WEGA', 1860),
    (NULL, 'KIT CRUZE 1,8 (FAP-3261/WOE-313/AKX-35723)', 'WEGA', 1870),
    (NULL, 'KIT ARGO CRONO 1,3 (AKX-35323 /FAP-2829 /FCI-1600 /WO-121)', 'WEGA', 1880),
    (NULL, 'KIT TRACKER 1,8 (FAP-3270/WOE-313/AKX-35723)', 'WEGA', 1890),
    (NULL, 'KIT NISSAN KICKS (JFA-0137/JFO-0197/FCI-1630/AKX-1399)', 'WEGA', 1900),
    (NULL, 'KIT RENAULT KWID (FAP-5218 AKX-1215 FCI-1630 WO-412)', 'WEGA', 1910),
    (NULL, 'KIT ETIOS F4041 (FAP-4041/JFO-0210/AKX-2161)', 'WEGA', 1920),
    (NULL, 'KIT VENTO (WOE-640/FAP-6012/2/FCI-1303/AKX-1100/C)', 'WEGA', 1930),
    (NULL, 'KIT SURAN/FOX 1,6MSI (FAP-2219/WO-346/FCI-1630/AKX-1129F)', 'WEGA', 1940),
    (NULL, 'KIT COROLLA 1,8 (AKX-1965, JFA-0285, WOE-803)', 'WEGA', 1950),
    (NULL, 'KIT SURAN/FOX 1,6 (AKX-35163/FAP-7007/FCI-1620/WO-340)', 'WEGA', 1960),
    (NULL, 'KIT ONIX 1,4 (FAP-3286/WO-130/FCI-1660/AKX-35723)', 'WEGA', 1970),
    (NULL, 'KIT ONIX 1,2 (FAP-3233/WO-139/FCI-1660/AKX-35725)', 'WEGA', 1980),
    (NULL, 'KIT CRUZE 1,4T (WR-150/WO-138/AKX-35725)', 'WEGA', 1990),
    (NULL, 'KIT CAPTUR (FAP-9299 WO-200 FCI-1630 AKX-1399)', 'WEGA', 2000),
    (NULL, 'KIT RENAULT DUSTER OROCH 2.0 (FAP-9299/WO-200/FCI-1630/AKX-1397)', 'WEGA', 2010),
    (NULL, 'KIT FIAT PALIO (AKX-35321/FAP-2831/FCI-1600/WO-120)', 'WEGA', 2020),
    (NULL, 'KIT FIAT PALIO ETORQ (WOE-912/FAP-9121/FCI-1600/AKX-35321)', 'WEGA', 2030),
    (NULL, 'KIT VW UP (FAP-3288 AKX-35280 FCI-1630 WO-346)', 'WEGA', 2040),
    (NULL, 'KIA CERATO 2,0 (AKX-2014/JFA-0H26/JFO-0598)', 'WEGA', 2050);

UPDATE products p
SET sort_order = e.sort_order
FROM shelf_order_expected e
WHERE (e.code IS NOT NULL AND p.code = e.code)
   OR (e.code IS NULL AND p.name = e.name AND p.brand IS NOT DISTINCT FROM e.brand);

-- Productos de filtros/lámparas/kits que no estén en el Excel (por ejemplo,
-- cargados a mano) se agregan al final, en orden alfabético.
WITH base AS (
    SELECT COALESCE(MAX(sort_order), 0) AS max_sort_order FROM products
),
remaining AS (
    SELECT p.id,
           ROW_NUMBER() OVER (ORDER BY p.name ASC, p.id ASC) AS row_number
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE c.name IN ('Filtro de Aire', 'Filtro de Habitáculo', 'Filtro de Combustible', 'Filtro de Aceite', 'Lámparas', 'Kits de Filtros')
      AND p.sort_order IS NULL
)
UPDATE products p
SET sort_order = base.max_sort_order + remaining.row_number * 10
FROM remaining, base
WHERE p.id = remaining.id;

DO $$
DECLARE
    expected_count INTEGER;
    matched_count INTEGER;
    missing_count INTEGER;
    unexpected_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO expected_count FROM shelf_order_expected;

    SELECT COUNT(*) INTO matched_count
    FROM shelf_order_expected e
    JOIN products p
      ON (e.code IS NOT NULL AND p.code = e.code)
      OR (e.code IS NULL AND p.name = e.name AND p.brand IS NOT DISTINCT FROM e.brand);

    IF matched_count <> expected_count THEN
        RAISE EXCEPTION 'Orden de estantes: se esperaban % productos y se encontraron %', expected_count, matched_count;
    END IF;

    SELECT COUNT(*) INTO missing_count
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE c.name IN ('Filtro de Aire', 'Filtro de Habitáculo', 'Filtro de Combustible', 'Filtro de Aceite', 'Lámparas', 'Kits de Filtros')
      AND p.sort_order IS NULL;

    IF missing_count > 0 THEN
        RAISE EXCEPTION 'Orden de estantes: % productos de filtros/lámparas/kits quedaron sin orden', missing_count;
    END IF;

    SELECT COUNT(*) INTO unexpected_count
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE c.name NOT IN ('Filtro de Aire', 'Filtro de Habitáculo', 'Filtro de Combustible', 'Filtro de Aceite', 'Lámparas', 'Kits de Filtros')
      AND p.sort_order IS NOT NULL;

    IF unexpected_count > 0 THEN
        RAISE EXCEPTION 'Orden de estantes: % productos de otras categorías tienen orden', unexpected_count;
    END IF;
END $$;

DROP TABLE shelf_order_expected;

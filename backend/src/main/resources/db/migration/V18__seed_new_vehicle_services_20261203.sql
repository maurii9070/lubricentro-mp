-- V18: incorpora los services nuevos de la hoja
-- 'CLIENTES 2026' de 'STOCK MP ESCRITORIO actualiz.xlsx'.
-- Generado por scripts/excel_to_sql.py.
--
-- Solo agrega vehículos y services nuevos. No modifica los existentes
-- y no genera movimientos de stock ni importes en caja.
-- Vehículos nuevos/actualizados: 18. Services nuevos: 18.
-- Fila 246 (ford fiesta) omitida: no tiene patente.

-- ============================================================
-- Vehículos
-- ============================================================

INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('AA178Z', 'TOYOTA HILUX 2016', 'ROBERTO GERMAN SALINAS', '3884158818')
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('AB505EP', 'RENAULT DUSTER', NULL, NULL)
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('AB544JI', 'RENAULT SANDER 1,6', NULL, NULL)
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('AB735GQ', 'FORD KA', 'VELAZQUEZ JUAN', '3884661116')
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('AB738RT', 'PEUGEOT 308 1,6', NULL, NULL)
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('AE172CK', 'VW GOL TREND', 'MARTIN GOMEZ', '3884431061')
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('AF221ZI', 'TOYOTA HILUX', NULL, '3884208404')
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('AF455QR', 'VW POLO', 'MAMANI JORGE ENRIQUE', '3884695858')
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('AF602IB', 'RENAULT LOGAN', 'ALBERTO (QUIPILDOR)', NULL)
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('AF640BU', 'JEEP RENEGADE', 'MAURO', '3884716277')
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('AF757QZ', 'RENAULT LOGAN', NULL, NULL)
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('BKF094', 'RENAULT CLIO', 'LOPEZ RODRIGO', '3884751558')
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('LUM931', 'FIAT FIORINO 2018', 'MATEO OMAR HERNANDEZ', '3885981552')
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('NSZ549', 'FORD ECOSPORT DIESEL 1,5', NULL, NULL)
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('OMI678', 'renault sandero stepway', 'JAVIER SARMIENTO', '3884614661')
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('ONW386', 'CHERY TIGGO 2,0', 'GUSTAVO CRUZ', '3884654860')
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('OQU100', 'FIAT LINEA', NULL, NULL)
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);
INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)
VALUES ('PHK918', 'VW SURAN 2015', 'HERRERA JUAN', '3886868111')
ON CONFLICT (license_plate) DO UPDATE
SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),
    phone = COALESCE(EXCLUDED.phone, vehicles.phone);

-- ============================================================
-- Historial de services
-- ============================================================

-- Fila 247: OMI678 - 2026-11-19
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-19 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '75 MIL EFECT')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'OMI678'),
           60664,
           'Próximo service: 70664 km | 75 MIL EFECT'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: FAP9273/ F1630/ A1397/ WO200'),
            ('Aceite: 10W40 TAMBOR')
        ) AS detail(description);

-- Fila 249: OQU100 - 2026-11-20
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-20 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '63 MIL EFECTIVO')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'OQU100'),
           154570,
           'Próximo service: 164570 km | 63 MIL EFECTIVO'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: FAP9121/WOE912/FCI1600'),
            ('Aceite: 15W40 TAMBOR')
        ) AS detail(description);

-- Fila 250: AE172CK - 2026-11-21
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-21 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '100 MIL TRANSF')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'AE172CK'),
           31574,
           'Próximo service: 41574 km | 100 MIL TRANSF'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: FAP7007/WO340/AKX35163/FCI1630'),
            ('Aceite: 5W30 TAMBOR')
        ) AS detail(description);

-- Fila 251: AB505EP - 2026-11-21
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-21 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '100 MIL TARJ')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'AB505EP'),
           84300,
           'Próximo service: 94300 km | 100 MIL TARJ'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: FAP9273 / WO200 / FCI1630 / AKX 1397'),
            ('Aceite: 10W40 TAMBOR')
        ) AS detail(description);

-- Fila 252: AF757QZ - 2026-11-24
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-24 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '82MIL EFECT')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'AF757QZ'),
           410000,
           'Próximo service: 420000 km | 82MIL EFECT'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: FAP9299/WO120'),
            ('Aceite: 5W30 TAMBOR')
        ) AS detail(description);

-- Fila 253: AB738RT - 2026-11-25
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-25 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '130MIL TARJETA 3CUOTAS')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'AB738RT'),
           118870,
           'Próximo service: 128870 km | 130MIL TARJETA 3CUOTAS'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: FAP4054/2 / AKX1446 / FCI1630 / WOE710'),
            ('Aceite: 10W40 TOTAL')
        ) AS detail(description);

-- Fila 254: ONW386 - 2026-11-26
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-26 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '140 MIL TRANSF + EFECTVO')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'ONW386'),
           103238,
           'Próximo service: 113238 km | 140 MIL TRANSF + EFECTVO'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: JFA0F00/JFO0906/AKX1700/JFC383'),
            ('Aceite: 5W30 TAMBOR')
        ) AS detail(description);

-- Fila 255: NSZ549 - 2026-11-26
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-26 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '87 MIL TRANSF')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'NSZ549'),
           129888,
           'Próximo service: 139888 km | 87 MIL TRANSF'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: FAP9286/WOE110/AKX35347F'),
            ('Aceite: 10W40 TAMBOR')
        ) AS detail(description);

-- Fila 256: AA178Z - 2026-11-27
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-27 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '160 MIL')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'AA178Z'),
           319284,
           'Próximo service: 329284 km | 160 MIL'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: KIT WEGA HILUX'),
            ('Aceite: 10W40 TAMBOR')
        ) AS detail(description);

-- Fila 257: LUM931 - 2026-11-27
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-27 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '80 MIL')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'LUM931'),
           267619,
           'Próximo service: 277619 km | 80 MIL'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: FAP4033/WO120/FCI1610'),
            ('Aceite: 10W40 TAMBOR')
        ) AS detail(description);

-- Fila 258: AF221ZI - 2026-11-27
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-27 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '190 MIL')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'AF221ZI'),
           23249,
           'Próximo service: 33249 km | 190 MIL'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: KIT WEGA HILUX'),
            ('Aceite: 5W30 TAMBOR')
        ) AS detail(description);

-- Fila 259: AF602IB - 2026-11-27
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-27 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '60 MIL TRANSFERENCIA')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'AF602IB'),
           367633,
           'Próximo service: 377633 km | 60 MIL TRANSFERENCIA'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: FAP9299/WO120'),
            ('Aceite: 10W40 TAMBOR')
        ) AS detail(description);

-- Fila 260: AF640BU - 2026-11-28
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-28 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '168 MIL TARJ 3 CUOTAS')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'AF640BU'),
           50500,
           'Próximo service: 60500 km | 168 MIL TARJ 3 CUOTAS'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: KIT TORO RENEGADE'),
            ('Aceite: 5W30 MOTORCRAFT ENV')
        ) AS detail(description);

-- Fila 261: PHK918 - 2026-11-30
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-30 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '58 MIL TRANSF')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'PHK918'),
           189474,
           'Próximo service: 199474 km | 58 MIL TRANSF'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: FAP 7007 / WO340'),
            ('Aceite: 10W40 TAMBOR')
        ) AS detail(description);

-- Fila 262: BKF094 - 2026-11-30
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-30 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '80 MIL TRANSF')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'BKF094'),
           NULL,
           '80 MIL TRANSF'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: WO200 / FCC2160 / FAP REGATTA 1037'),
            ('Aceite: 15W40 TAMBOR')
        ) AS detail(description);

-- Fila 263: AF455QR - 2026-11-30
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-30 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '100 MIL EFECTIVO')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'AF455QR'),
           132859,
           'Próximo service: 14859 km | 100 MIL EFECTIVO'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: WO340 / FAP2219'),
            ('Aceite: 5W30 TAMBOR')
        ) AS detail(description);

-- Fila 264: AB735GQ - 2026-11-30
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-11-30 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '89 MIL TARJ 3 CUOTAS')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'AB735GQ'),
           143301,
           'Próximo service: 153301 km | 89 MIL TARJ 3 CUOTAS'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: FAP9296 / WO156 / FCI1694'),
            ('Aceite: 10W40 TAMBOR')
        ) AS detail(description);

-- Fila 265: AB544JI - 2026-12-01
WITH inserted_sale AS (
    INSERT INTO sales (operation_date, shift, operation_type, calculated_subtotal, total_charged, status, notes)
    VALUES ('2026-12-01 00:00:00', 'MORNING', 'SERVICE', 0.00, 0.00, 'COMPLETED', '75 mil TRANSF')
    RETURNING id
),
inserted_service AS (
    INSERT INTO vehicle_services (sale_id, vehicle_id, mileage, technical_notes)
    SELECT id,
           (SELECT id FROM vehicles WHERE license_plate = 'AB544JI'),
           104943,
           'Próximo service: 114943 km | 75 mil TRANSF'
    FROM inserted_sale
)
INSERT INTO sale_details (sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)
SELECT id, NULL, detail.description, 1.00, 0.00
FROM inserted_sale
CROSS JOIN (VALUES
            ('Filtros: FAP4878/1 / WO200 / FCI1630 / AKX1399'),
            ('Aceite: 10W40 TAMBOR')
        ) AS detail(description);

-- ============================================================
-- Sincronización defensiva de secuencias
-- ============================================================

SELECT setval(pg_get_serial_sequence('vehicles', 'id'), COALESCE(MAX(id), 0) + 1, false) FROM vehicles;
SELECT setval(pg_get_serial_sequence('sales', 'id'), COALESCE(MAX(id), 0) + 1, false) FROM sales;
SELECT setval(pg_get_serial_sequence('sale_details', 'id'), COALESCE(MAX(id), 0) + 1, false) FROM sale_details;

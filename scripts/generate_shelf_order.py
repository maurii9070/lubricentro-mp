#!/usr/bin/env python3
"""Genera la migración Flyway del orden físico de estantes.

Toma el orden de las filas de la hoja 'STOCK MP' del Excel de stock y lo
traduce a una columna `sort_order` en `products`. Solo se ordenan los
productos que están en la primera hoja: filtros, lámparas y kits. El resto
de las categorías queda con `sort_order` en NULL y se sigue ordenando por
nombre.

El script no modifica migraciones existentes: escribe únicamente
`V19__add_product_shelf_order.sql`.

Uso:
    python scripts/generate_shelf_order.py "STOCK MP ESCRITORIO actualiz.xlsx"
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import openpyxl

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))

from excel_to_sql import (  # noqa: E402
    KIT_ALIASES,
    build_seed_indexes,
    normalize_name,
    parse_stock_sheet,
    read_seed_products,
    sql_text,
)

# Categorías que siguen el orden físico de la primera hoja del Excel.
SHELF_CATEGORIES = (
    "Filtro de Aire",
    "Filtro de Habitáculo",
    "Filtro de Combustible",
    "Filtro de Aceite",
    "Lámparas",
    "Kits de Filtros",
)

POSITION_STEP = 10
VERSION = "V19"
DESCRIPTION = "add_product_shelf_order"


def build_shelf_rows(excel_path: Path, migration_dir: Path) -> list[tuple[str | None, str | None, str | None, int]]:
    """Devuelve (code, name, brand, sort_order) en el orden del Excel."""
    workbook = openpyxl.load_workbook(excel_path, data_only=True)
    stock_products = parse_stock_sheet(workbook["STOCK MP"])

    seeds = read_seed_products(migration_dir)
    _, by_code, kits, _ = build_seed_indexes(seeds)

    rows: list[tuple[str | None, str | None, str | None, int]] = []
    seen: set[tuple] = set()

    for product in stock_products:
        if product.category not in SHELF_CATEGORIES:
            continue

        if product.category == "Kits de Filtros":
            base = KIT_ALIASES.get(normalize_name(product.name), normalize_name(product.name))
            seed = kits.get(base)
            if seed is None:
                raise ValueError(
                    f"Fila {product.row}: no se encontró el kit {product.name!r} en las semillas."
                )
            key = ("name", seed.name, seed.brand)
            entry = (None, seed.name, seed.brand)
        else:
            if not product.code:
                raise ValueError(f"Fila {product.row}: producto sin código en la hoja STOCK MP.")
            seed = by_code.get(product.code)
            if seed is None:
                raise ValueError(
                    f"Fila {product.row}: no se encontró el código {product.code!r} en las semillas."
                )
            key = ("code", product.code)
            entry = (product.code, None, None)

        if key in seen:
            raise ValueError(f"Fila {product.row}: producto duplicado ({key}).")
        seen.add(key)

        position = len(rows) * POSITION_STEP + POSITION_STEP
        rows.append((*entry, position))

    expected = sum(1 for seed in seeds if seed.category in SHELF_CATEGORIES)
    if len(rows) != expected:
        raise ValueError(
            f"Se esperaban {expected} productos de filtros/lámparas/kits y se armaron {len(rows)}."
        )

    return rows


def generate_migration(rows: list[tuple[str | None, str | None, str | None, int]], excel_name: str) -> str:
    categories = ", ".join(sql_text(category) for category in SHELF_CATEGORIES)

    values = ",\n".join(
        f"    ({sql_text(code)}, {sql_text(name)}, {sql_text(brand)}, {position})"
        for code, name, brand, position in rows
    )

    return f"""-- {VERSION}: agrega `sort_order` y carga el orden físico de la hoja 'STOCK MP'
-- de '{excel_name}'.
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
{values};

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
    WHERE c.name IN ({categories})
      AND p.sort_order IS NULL
)
UPDATE products p
SET sort_order = base.max_sort_order + remaining.row_number * {POSITION_STEP}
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
    WHERE c.name IN ({categories})
      AND p.sort_order IS NULL;

    IF missing_count > 0 THEN
        RAISE EXCEPTION 'Orden de estantes: % productos de filtros/lámparas/kits quedaron sin orden', missing_count;
    END IF;

    SELECT COUNT(*) INTO unexpected_count
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE c.name NOT IN ({categories})
      AND p.sort_order IS NOT NULL;

    IF unexpected_count > 0 THEN
        RAISE EXCEPTION 'Orden de estantes: % productos de otras categorías tienen orden', unexpected_count;
    END IF;
END $$;

DROP TABLE shelf_order_expected;
"""


def main() -> None:
    parser = argparse.ArgumentParser(description="Genera la migración del orden físico de estantes.")
    parser.add_argument(
        "excel",
        nargs="?",
        default="STOCK MP ESCRITORIO actualiz.xlsx",
        help="Ruta al archivo Excel.",
    )
    parser.add_argument(
        "--migration-dir",
        default="backend/src/main/resources/db/migration",
        help="Directorio de migraciones Flyway.",
    )
    args = parser.parse_args()

    excel_path = Path(args.excel)
    if not excel_path.exists():
        raise FileNotFoundError(f"No se encontró el Excel: {excel_path}")

    migration_dir = Path(args.migration_dir)
    rows = build_shelf_rows(excel_path, migration_dir)
    sql = generate_migration(rows, excel_path.name)

    output = migration_dir / f"{VERSION}__{DESCRIPTION}.sql"
    output.write_text(sql, encoding="utf-8")

    print(f"Excel: {excel_path}")
    print(f"Productos con orden: {len(rows)}")
    print(f"Migración generada: {output}")


if __name__ == "__main__":
    main()

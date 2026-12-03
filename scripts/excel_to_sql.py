#!/usr/bin/env python3
"""Genera las migraciones Flyway de sincronización desde el Excel de stock.

El script es deliberadamente conservador:
  * solo actualiza stock, depósito, precio y categoría;
  * no crea ni elimina productos;
  * no renombra kits ni toca la descripción de sus componentes;
  * no modifica migraciones ya existentes.

Uso:
    python scripts/excel_to_sql.py "STOCK MP ESCRITORIO actualiz.xlsx"
"""

from __future__ import annotations

import argparse
import re
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from typing import Iterable

import openpyxl

MONEY = Decimal("0.01")

SEED_FILES = (
    "V9__seed_wega_filters.sql",
    "V10__seed_lamps.sql",
    "V11__seed_filter_kits.sql",
    "V12__seed_oils_and_shop_products.sql",
)

STOCK_CATEGORY_HEADERS = {
    68: "Filtro de Habitáculo",
    100: "Filtro de Combustible",
    134: "Filtro de Aceite",
    178: "Kits de Filtros",
}

# Las lámparas están entre los filtros de aceite y los kits, pero tienen su
# propia categoría. El Excel no tiene una fila de cabecera para ellas.
LAMP_ROWS = range(167, 178)

GULF_ALIASES = {
    "OW20": "ACEITE GULF 0W20",
    "5W30": "ACEITE GULF 5W30",
    "10W40": "ACEITE GULF 10W40",
    "5W40": "ACEITE GULF 5W40",
    "15W40": "ACEITE GULF 15W40",
}

# El kit cambió de nombre en el Excel (FAP -> FCD), pero en la base se
# conserva el nombre histórico con su descripción.
KIT_ALIASES = {
    "KIT AMAROK FCD-0919": "KIT AMAROK FAP 0919",
}

BRAND_HEADER_MAP = {
    "PETRONA": "PETRONAS",
    "PETRONAS": "PETRONAS",
    "VALVOLINE": "VALVOLINE",
    "YPF": "YPF",
    "WALKER": "WALKER",
    "WURTH": "WURTH",
    "TOTAL": "TOTAL",
    "GULF": "GULF",
    "SHELL": "SHELL",
    "ELF": "ELF",
    "MOTORCRAFT": "MOTORCRAFT",
    "CASTROL": "CASTROL",
    "BARDHAL": "BARDHAL",
}

PRODUCT_VALUES_RE = re.compile(
    r"VALUES \(\(SELECT id FROM categories WHERE name = '([^']+)'\), "
    r"(NULL|'([^']*)'), '([^']*)', (NULL|'([^']*)'), (TRUE|FALSE), "
    r"(\d+), (\d+), (\d+), ([0-9.]+), (TRUE|FALSE)\)"
)

BRAND_HEADER_RE = re.compile(r"^(?:STOCK|SOTCK)\s+([A-Z]+)")


@dataclass(frozen=True)
class SeedProduct:
    source: str
    category: str
    code: str | None
    name: str
    brand: str | None
    local_stock: int
    warehouse_stock: int
    min_stock: int
    list_price: Decimal


@dataclass(frozen=True)
class ExcelProduct:
    row: int
    category: str
    code: str | None
    name: str
    brand: str | None
    local_stock: int
    warehouse_stock: int
    list_price: Decimal | None


@dataclass(frozen=True)
class ExpectedUpdate:
    seed: SeedProduct
    category: str
    local_stock: int
    warehouse_stock: int
    list_price: Decimal
    changed_fields: tuple[str, ...]


@dataclass(frozen=True)
class VehicleRecord:
    license_plate: str
    brand_model: str
    owner_name: str | None
    phone: str | None


@dataclass(frozen=True)
class ServiceRecord:
    row: int
    operation_date: date
    license_plate: str
    mileage: int | None
    technical_notes: str | None
    notes: str | None
    filters: str | None
    oil: str | None


def normalize_name(value: object) -> str:
    return re.sub(r"\s+", " ", str(value).strip()).upper()


def normalize_plate(value: object) -> str:
    return re.sub(r"[^A-Z0-9]", "", str(value).upper())


def parse_int(value: object) -> int | None:
    if value is None:
        return None
    text = str(value).strip().lower()
    if not text:
        return None
    if text.startswith("x"):
        text = text[1:]
    try:
        return int(Decimal(text))
    except Exception:
        return None


def parse_money(value: object) -> Decimal | None:
    if value is None:
        return None
    text = str(value).strip()
    if not text:
        return None
    match = re.search(r"-?\d+(?:[.,]\d+)?", text.replace("$", ""))
    if not match:
        return None
    raw = match.group(0).replace(",", ".")
    try:
        return Decimal(raw).quantize(MONEY, rounding=ROUND_HALF_UP)
    except Exception:
        return None


def sql_text(value: str | None) -> str:
    if value is None:
        return "NULL"
    return "'" + value.replace("'", "''") + "'"


def sql_date(value: date) -> str:
    return "'" + value.isoformat() + " 00:00:00'"


def clean_text(value: object) -> str | None:
    if value is None:
        return None
    text = re.sub(r"\s+", " ", str(value).strip())
    return text or None


def owner_name(first: object, contact: object) -> str | None:
    first_text = clean_text(first)
    contact_text = clean_text(contact)
    if not first_text:
        return contact_text.upper() if contact_text else None
    owner = first_text.upper()
    if contact_text:
        owner += f" ({contact_text.upper()})"
    return owner


def phone_text(value: object) -> str | None:
    if value is None:
        return None
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    text = clean_text(value)
    if not text:
        return None
    if re.fullmatch(r"\d+\.0+", text):
        return text.split(".")[0]
    return text


def read_seed_products(migration_dir: Path) -> list[SeedProduct]:
    products: list[SeedProduct] = []
    for filename in SEED_FILES:
        path = migration_dir / filename
        if not path.exists():
            raise FileNotFoundError(f"No se encontró la migración {path}")
        for line in path.read_text(encoding="utf-8").splitlines():
            if not line.strip().startswith("VALUES"):
                continue
            match = PRODUCT_VALUES_RE.search(line.rstrip().rstrip(";"))
            if not match:
                continue
            (
                category,
                code_raw,
                code,
                name,
                brand_raw,
                brand,
                _tracks,
                local_stock,
                warehouse_stock,
                min_stock,
                list_price,
                _active,
            ) = match.groups()
            products.append(
                SeedProduct(
                    source=filename,
                    category=category,
                    code=code if code_raw != "NULL" else None,
                    name=name,
                    brand=brand if brand_raw != "NULL" else None,
                    local_stock=int(local_stock),
                    warehouse_stock=int(warehouse_stock),
                    min_stock=int(min_stock),
                    list_price=Decimal(list_price).quantize(MONEY),
                )
            )
    return products


def parse_stock_sheet(worksheet) -> list[ExcelProduct]:
    products: list[ExcelProduct] = []
    category = "Filtro de Aire"

    for row in range(3, 211):
        if row in STOCK_CATEGORY_HEADERS:
            category = STOCK_CATEGORY_HEADERS[row]
            continue
        if row in LAMP_ROWS:
            category = "Lámparas"

        raw = worksheet.cell(row, 1).value
        if raw is None or not str(raw).strip():
            continue
        raw_text = str(raw).strip()

        local_raw = worksheet.cell(row, 3).value
        warehouse_raw = worksheet.cell(row, 4).value
        price_raw = worksheet.cell(row, 5).value

        # Filas de cabecera o notas sin datos de producto.
        if local_raw is None and warehouse_raw is None and (
            price_raw is None or parse_int(price_raw) == 0
        ):
            continue

        price = parse_money(price_raw)
        warehouse_stock = parse_int(warehouse_raw) or 0

        if raw_text == "FCI-1650/1880":
            parts = str(local_raw).split("/") if local_raw is not None else []
            local_first = parse_int(parts[0]) if parts else 0
            local_second = parse_int(parts[1]) if len(parts) > 1 else 0
            products.append(
                ExcelProduct(
                    row=row,
                    category=category,
                    code="FCI-1650",
                    name="FCI-1650",
                    brand="WEGA",
                    local_stock=local_first or 0,
                    warehouse_stock=warehouse_stock,
                    list_price=price,
                )
            )
            products.append(
                ExcelProduct(
                    row=row,
                    category=category,
                    code="FCI-1880",
                    name="FCI-1880",
                    brand="WEGA",
                    local_stock=local_second or 0,
                    warehouse_stock=warehouse_stock,
                    list_price=price,
                )
            )
            continue

        if category == "Kits de Filtros":
            code = None
            name = raw_text
        else:
            code = raw_text
            name = raw_text
            lamp_match = re.match(r"^((?:AH|AS)-\d+)\s+(.+)$", raw_text)
            if lamp_match:
                code = lamp_match.group(1)
                name = lamp_match.group(2)

        products.append(
            ExcelProduct(
                row=row,
                category=category,
                code=code,
                name=name,
                brand="WEGA",
                local_stock=parse_int(local_raw) or 0,
                warehouse_stock=warehouse_stock,
                list_price=price,
            )
        )

    return products


def detect_brand(value: object) -> str | None:
    if value is None:
        return None
    match = BRAND_HEADER_RE.match(normalize_name(value))
    if not match:
        return None
    return BRAND_HEADER_MAP.get(match.group(1))


def parse_oils_sheet(worksheet) -> list[ExcelProduct]:
    products: list[ExcelProduct] = []
    brand: str | None = None

    for row in range(1, worksheet.max_row + 1):
        header_brand = None
        for column in (1, 2, 3):
            header_brand = detect_brand(worksheet.cell(row, column).value)
            if header_brand:
                break
        if header_brand:
            brand = header_brand
            continue

        name_raw = worksheet.cell(row, 1).value
        if name_raw is None or not str(name_raw).strip():
            continue

        quantity_raw = worksheet.cell(row, 3).value
        if quantity_raw is None or not re.match(r"^[xX]?\d", str(quantity_raw).strip()):
            continue

        canonical_name = normalize_name(name_raw)
        if brand == "GULF":
            canonical_name = GULF_ALIASES.get(canonical_name, canonical_name)

        products.append(
            ExcelProduct(
                row=row,
                category="",  # se toma de la semilla al matchear
                code=None,
                name=canonical_name,
                brand=brand,
                local_stock=parse_int(quantity_raw) or 0,
                warehouse_stock=0,
                list_price=parse_money(worksheet.cell(row, 5).value),
            )
        )

    return products


def build_seed_indexes(seeds: Iterable[SeedProduct]):
    seeds = list(seeds)
    by_code = {product.code: product for product in seeds if product.code}
    kits: dict[str, SeedProduct] = {}
    oils: dict[tuple[str, str | None], SeedProduct] = {}

    for product in seeds:
        if product.code is not None:
            continue
        if product.category == "Kits de Filtros":
            base = re.sub(r"\s*\(.*$", "", product.name).strip()
            kits[normalize_name(base)] = product
        else:
            oils[(normalize_name(product.name), product.brand)] = product

    return seeds, by_code, kits, oils


def build_expected_updates(
    stock_products: list[ExcelProduct],
    oil_products: list[ExcelProduct],
    seeds: list[SeedProduct],
    by_code: dict[str, SeedProduct],
    kits: dict[str, SeedProduct],
    oils: dict[tuple[str, str | None], SeedProduct],
) -> tuple[list[ExpectedUpdate], list[SeedProduct]]:
    expected: list[ExpectedUpdate] = []
    used: set[int] = set()
    keys: set[tuple] = set()

    def changed_fields(
        seed: SeedProduct,
        category: str,
        local_stock: int,
        warehouse_stock: int,
        list_price: Decimal,
    ) -> tuple[str, ...]:
        changes: list[str] = []
        if seed.category != category:
            changes.append(f"category: {seed.category} -> {category}")
        if seed.local_stock != local_stock:
            changes.append(f"local_stock: {seed.local_stock} -> {local_stock}")
        if seed.warehouse_stock != warehouse_stock:
            changes.append(
                f"warehouse_stock: {seed.warehouse_stock} -> {warehouse_stock}"
            )
        if seed.list_price != list_price:
            changes.append(f"list_price: {seed.list_price} -> {list_price}")
        return tuple(changes)

    for product in stock_products:
        if product.code:
            seed = by_code.get(product.code)
            if seed is None:
                raise ValueError(
                    f"Fila {product.row}: no existe el producto con código "
                    f"{product.code!r} en las semillas"
                )
            key = ("code", product.code)
        else:
            base = KIT_ALIASES.get(normalize_name(product.name), normalize_name(product.name))
            seed = kits.get(base)
            if seed is None:
                raise ValueError(
                    f"Fila {product.row}: no existe el kit {product.name!r} en las semillas"
                )
            key = ("name", seed.name, seed.brand)

        if key in keys:
            raise ValueError(f"Fila {product.row}: producto duplicado en el Excel ({key})")
        keys.add(key)

        if id(seed) in used:
            raise ValueError(
                f"Fila {product.row}: el producto {seed.name!r} ya fue matcheado por otra fila"
            )
        used.add(id(seed))

        price = product.list_price if product.list_price is not None else seed.list_price
        changes = changed_fields(
            seed, product.category, product.local_stock, product.warehouse_stock, price
        )
        if changes:
            expected.append(
                ExpectedUpdate(
                    seed=seed,
                    category=product.category,
                    local_stock=product.local_stock,
                    warehouse_stock=product.warehouse_stock,
                    list_price=price,
                    changed_fields=changes,
                )
            )

    for product in oil_products:
        key = (normalize_name(product.name), product.brand)
        seed = oils.get(key)
        if seed is None:
            raise ValueError(
                f"Fila {product.row}: no existe el aceite/accesorio "
                f"{product.name!r} ({product.brand}) en las semillas"
            )
        if key in keys:
            raise ValueError(f"Fila {product.row}: producto duplicado en el Excel ({key})")
        keys.add(key)
        if id(seed) in used:
            raise ValueError(
                f"Fila {product.row}: el producto {seed.name!r} ya fue matcheado por otra fila"
            )
        used.add(id(seed))

        price = product.list_price if product.list_price is not None else seed.list_price
        changes = changed_fields(
            seed,
            seed.category,
            product.local_stock,
            seed.warehouse_stock,
            price,
        )
        if changes:
            expected.append(
                ExpectedUpdate(
                    seed=seed,
                    category=seed.category,
                    local_stock=product.local_stock,
                    warehouse_stock=seed.warehouse_stock,
                    list_price=price,
                    changed_fields=changes,
                )
            )

    unmatched = [seed for seed in seeds if id(seed) not in used]
    return expected, unmatched


def generate_stock_migration(
    updates: list[ExpectedUpdate],
    source_name: str,
    version: str,
) -> str:
    lines: list[str] = []
    lines.append(f"-- {version}: sincroniza stock, depósito, precios y categorías desde")
    lines.append(f"-- '{source_name}' (hojas STOCK MP y ACIETES).")
    lines.append("-- Generado por scripts/excel_to_sql.py.")
    lines.append("--")
    lines.append("-- Solo actualiza datos. No crea ni elimina productos, no renombra kits")
    lines.append("-- y no modifica la descripción de los componentes de los kits.")
    lines.append(f"-- Cambios incluidos: {len(updates)}.")
    lines.append("")
    lines.append("CREATE TEMP TABLE stock_sync_expected (")
    lines.append("    code VARCHAR(50),")
    lines.append("    name VARCHAR(200),")
    lines.append("    brand VARCHAR(100),")
    lines.append("    category_name VARCHAR(100) NOT NULL,")
    lines.append("    local_stock INTEGER NOT NULL,")
    lines.append("    warehouse_stock INTEGER NOT NULL,")
    lines.append("    list_price NUMERIC(10, 2) NOT NULL")
    lines.append(") ON COMMIT DROP;")
    lines.append("")
    lines.append(
        "INSERT INTO stock_sync_expected "
        "(code, name, brand, category_name, local_stock, warehouse_stock, list_price)"
    )
    lines.append("VALUES")

    values: list[str] = []
    for update in updates:
        seed = update.seed
        if seed.code is not None:
            code = sql_text(seed.code)
            name = "NULL"
            brand = "NULL"
        else:
            code = "NULL"
            name = sql_text(seed.name)
            brand = sql_text(seed.brand)
        values.append(
            "    ("
            + ", ".join(
                (
                    code,
                    name,
                    brand,
                    sql_text(update.category),
                    str(update.local_stock),
                    str(update.warehouse_stock),
                    f"{update.list_price:.2f}",
                )
            )
            + ")"
        )
    lines.append(",\n".join(values) + ";")
    lines.append("")
    lines.append("UPDATE products p")
    lines.append("SET local_stock = e.local_stock,")
    lines.append("    warehouse_stock = e.warehouse_stock,")
    lines.append("    list_price = e.list_price,")
    lines.append("    category_id = c.id")
    lines.append("FROM stock_sync_expected e")
    lines.append("JOIN categories c ON c.name = e.category_name")
    lines.append("WHERE (e.code IS NOT NULL AND p.code = e.code)")
    lines.append(
        "   OR (e.code IS NULL AND p.name = e.name "
        "AND p.brand IS NOT DISTINCT FROM e.brand);"
    )
    lines.append("")
    lines.append("DO $$")
    lines.append("DECLARE")
    lines.append("    expected_count INTEGER;")
    lines.append("    matched_count INTEGER;")
    lines.append("    mismatch_count INTEGER;")
    lines.append("BEGIN")
    lines.append("    SELECT COUNT(*) INTO expected_count FROM stock_sync_expected;")
    lines.append("")
    lines.append("    SELECT COUNT(*) INTO matched_count")
    lines.append("    FROM stock_sync_expected e")
    lines.append("    JOIN products p")
    lines.append("      ON (e.code IS NOT NULL AND p.code = e.code)")
    lines.append(
        "      OR (e.code IS NULL AND p.name = e.name "
        "AND p.brand IS NOT DISTINCT FROM e.brand);"
    )
    lines.append("")
    lines.append("    IF matched_count <> expected_count THEN")
    lines.append(
        "        RAISE EXCEPTION 'Sincronización de stock: se esperaban % productos "
        "y se encontraron %', expected_count, matched_count;"
    )
    lines.append("    END IF;")
    lines.append("")
    lines.append("    SELECT COUNT(*) INTO mismatch_count")
    lines.append("    FROM stock_sync_expected e")
    lines.append("    JOIN products p")
    lines.append("      ON (e.code IS NOT NULL AND p.code = e.code)")
    lines.append(
        "      OR (e.code IS NULL AND p.name = e.name "
        "AND p.brand IS NOT DISTINCT FROM e.brand)"
    )
    lines.append("    JOIN categories c ON c.name = e.category_name")
    lines.append("    WHERE p.local_stock <> e.local_stock")
    lines.append("       OR p.warehouse_stock <> e.warehouse_stock")
    lines.append("       OR p.list_price <> e.list_price")
    lines.append("       OR p.category_id <> c.id;")
    lines.append("")
    lines.append("    IF mismatch_count > 0 THEN")
    lines.append(
        "        RAISE EXCEPTION 'Sincronización de stock: % productos no quedaron "
        "con los valores esperados', mismatch_count;"
    )
    lines.append("    END IF;")
    lines.append("END $$;")
    lines.append("")
    lines.append("DROP TABLE stock_sync_expected;")
    lines.append("")

    return "\n".join(lines)


def read_last_service_date(migration_dir: Path) -> date:
    dates: list[date] = []
    for path in sorted(migration_dir.glob("V*__seed_*service*.sql")):
        text = path.read_text(encoding="utf-8")
        for match in re.finditer(
            r"INSERT INTO sales \(operation_date, shift, operation_type,"
            r" calculated_subtotal, total_charged, status, notes\)\s+"
            r"VALUES \('([0-9]{4}-[0-9]{2}-[0-9]{2})",
            text,
        ):
            dates.append(date.fromisoformat(match.group(1)))
    if not dates:
        raise ValueError("No se encontró ningún historial de services en las migraciones")
    return max(dates)


def parse_clients_sheet(
    worksheet,
    last_imported_date: date,
) -> tuple[list[VehicleRecord], list[ServiceRecord], list[tuple[int, str]]]:
    vehicles: dict[str, VehicleRecord] = {}
    services: list[ServiceRecord] = []
    skipped: list[tuple[int, str]] = []

    for row in range(2, worksheet.max_row + 1):
        values = [worksheet.cell(row, column).value for column in range(1, 12)]
        if not any(value is not None and str(value).strip() for value in values):
            continue

        operation_date_raw = values[9]
        if not isinstance(operation_date_raw, datetime):
            continue
        operation_date = operation_date_raw.date()
        if operation_date <= last_imported_date:
            continue

        plate = normalize_plate(values[4]) if values[4] else None
        if not plate:
            skipped.append((row, clean_text(values[3]) or "sin vehículo"))
            continue

        brand_model = clean_text(values[3]) or "SIN MODELO"
        owner = owner_name(values[0], values[1])
        phone = phone_text(values[2])

        existing = vehicles.get(plate)
        if existing is None:
            vehicles[plate] = VehicleRecord(
                license_plate=plate,
                brand_model=brand_model,
                owner_name=owner,
                phone=phone,
            )
        else:
            vehicles[plate] = VehicleRecord(
                license_plate=plate,
                brand_model=existing.brand_model,
                owner_name=owner or existing.owner_name,
                phone=phone or existing.phone,
            )

        mileage = parse_int(values[5])
        next_service = parse_int(values[6])
        observations = clean_text(values[10])
        filters = clean_text(values[7])
        oil = clean_text(values[8])

        if next_service is not None:
            technical_notes = f"Próximo service: {next_service} km"
            if observations:
                technical_notes += f" | {observations}"
        else:
            technical_notes = observations

        services.append(
            ServiceRecord(
                row=row,
                operation_date=operation_date,
                license_plate=plate,
                mileage=mileage,
                technical_notes=technical_notes,
                notes=observations,
                filters=filters,
                oil=oil,
            )
        )

    return list(vehicles.values()), services, skipped


def generate_clients_migration(
    vehicles: list[VehicleRecord],
    services: list[ServiceRecord],
    skipped: list[tuple[int, str]],
    source_name: str,
    version: str,
) -> str:
    lines: list[str] = []
    lines.append(f"-- {version}: incorpora los services nuevos de la hoja")
    lines.append(f"-- 'CLIENTES 2026' de '{source_name}'.")
    lines.append("-- Generado por scripts/excel_to_sql.py.")
    lines.append("--")
    lines.append("-- Solo agrega vehículos y services nuevos. No modifica los existentes")
    lines.append("-- y no genera movimientos de stock ni importes en caja.")
    lines.append(
        f"-- Vehículos nuevos/actualizados: {len(vehicles)}. "
        f"Services nuevos: {len(services)}."
    )
    for row, description in skipped:
        lines.append(f"-- Fila {row} ({description}) omitida: no tiene patente.")
    lines.append("")

    lines.append("-- ============================================================")
    lines.append("-- Vehículos")
    lines.append("-- ============================================================")
    lines.append("")
    for vehicle in sorted(vehicles, key=lambda item: item.license_plate):
        lines.append(
            "INSERT INTO vehicles (license_plate, brand_model, owner_name, phone)"
        )
        lines.append(
            "VALUES ("
            + ", ".join(
                (
                    sql_text(vehicle.license_plate),
                    sql_text(vehicle.brand_model),
                    sql_text(vehicle.owner_name),
                    sql_text(vehicle.phone),
                )
            )
            + ")"
        )
        lines.append("ON CONFLICT (license_plate) DO UPDATE")
        lines.append(
            "SET owner_name = COALESCE(EXCLUDED.owner_name, vehicles.owner_name),"
        )
        lines.append(
            "    phone = COALESCE(EXCLUDED.phone, vehicles.phone);"
        )
    lines.append("")

    lines.append("-- ============================================================")
    lines.append("-- Historial de services")
    lines.append("-- ============================================================")
    lines.append("")

    for service in sorted(services, key=lambda item: (item.operation_date, item.row)):
        lines.append(
            f"-- Fila {service.row}: {service.license_plate} - "
            f"{service.operation_date.isoformat()}"
        )
        lines.append("WITH inserted_sale AS (")
        lines.append(
            "    INSERT INTO sales (operation_date, shift, operation_type, "
            "calculated_subtotal, total_charged, status, notes)"
        )
        lines.append(
            "    VALUES ("
            + ", ".join(
                (
                    sql_date(service.operation_date),
                    "'MORNING'",
                    "'SERVICE'",
                    "0.00",
                    "0.00",
                    "'COMPLETED'",
                    sql_text(service.notes),
                )
            )
            + ")"
        )
        lines.append("    RETURNING id")
        lines.append("),")
        lines.append("inserted_service AS (")
        lines.append(
            "    INSERT INTO vehicle_services "
            "(sale_id, vehicle_id, mileage, technical_notes)"
        )
        lines.append("    SELECT id,")
        lines.append(
            "           (SELECT id FROM vehicles WHERE license_plate = "
            + sql_text(service.license_plate)
            + "),"
        )
        lines.append(
            "           "
            + (str(service.mileage) if service.mileage is not None else "NULL")
            + ","
        )
        lines.append(
            "           " + sql_text(service.technical_notes)
        )
        lines.append("    FROM inserted_sale")
        lines.append(")")

        details: list[str] = []
        if service.filters:
            details.append(f"Filtros: {service.filters}")
        if service.oil:
            details.append(f"Aceite: {service.oil}")

        lines.append(
            "INSERT INTO sale_details "
            "(sale_id, product_id, description_snapshot, quantity, unit_price_snapshot)"
        )
        if details:
            lines.append("SELECT id, NULL, detail.description, 1.00, 0.00")
            lines.append("FROM inserted_sale")
            lines.append("CROSS JOIN (VALUES")
            detail_values = ",\n".join(
                "            (" + sql_text(detail) + ")" for detail in details
            )
            lines.append(detail_values)
            lines.append("        ) AS detail(description);")
        else:
            lines.append(
                "SELECT id, NULL, 'Sin detalle', 1.00, 0.00 "
                "FROM inserted_sale WHERE FALSE;"
            )
        lines.append("")

    lines.append("-- ============================================================")
    lines.append("-- Sincronización defensiva de secuencias")
    lines.append("-- ============================================================")
    lines.append("")
    lines.append(
        "SELECT setval(pg_get_serial_sequence('vehicles', 'id'), "
        "COALESCE(MAX(id), 0) + 1, false) FROM vehicles;"
    )
    lines.append(
        "SELECT setval(pg_get_serial_sequence('sales', 'id'), "
        "COALESCE(MAX(id), 0) + 1, false) FROM sales;"
    )
    lines.append(
        "SELECT setval(pg_get_serial_sequence('sale_details', 'id'), "
        "COALESCE(MAX(id), 0) + 1, false) FROM sale_details;"
    )
    lines.append("")

    return "\n".join(lines)


def write_migration(migration_dir: Path, version: str, description: str, content: str) -> Path:
    path = migration_dir / f"{version}__{description}.sql"
    path.write_text(content, encoding="utf-8")
    return path


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Genera V17 (stock) y V18 (clientes) desde el Excel."
    )
    parser.add_argument(
        "excel",
        nargs="?",
        default="STOCK MP ESCRITORIO actualiz.xlsx",
        help="Ruta al archivo Excel actualizado.",
    )
    parser.add_argument(
        "--migration-dir",
        default="backend/src/main/resources/db/migration",
        help="Directorio de migraciones Flyway.",
    )
    parser.add_argument(
        "--skip-clients",
        action="store_true",
        help="Solo genera la migración de stock.",
    )
    args = parser.parse_args()

    excel_path = Path(args.excel)
    if not excel_path.exists():
        raise FileNotFoundError(f"No se encontró el Excel: {excel_path}")

    migration_dir = Path(args.migration_dir)
    workbook = openpyxl.load_workbook(excel_path, data_only=True)

    seeds = read_seed_products(migration_dir)
    seeds, by_code, kits, oils = build_seed_indexes(seeds)

    stock_products = parse_stock_sheet(workbook["STOCK MP"])
    oil_products = parse_oils_sheet(workbook["ACIETES "])
    updates, unmatched = build_expected_updates(
        stock_products, oil_products, seeds, by_code, kits, oils
    )

    if unmatched:
        raise ValueError(
            "Hay productos de las semillas que no aparecen en el Excel: "
            + ", ".join(sorted(product.name for product in unmatched))
        )

    stock_sql = generate_stock_migration(updates, excel_path.name, "V17")
    stock_path = write_migration(
        migration_dir,
        "V17",
        "sync_product_stock_from_excel_20261203",
        stock_sql,
    )

    print(f"Excel: {excel_path}")
    print(f"Productos leídos: {len(stock_products) + len(oil_products)}")
    print(f"Cambios de stock/precio/categoría: {len(updates)}")
    for update in updates:
        print(
            f"  - {update.seed.code or update.seed.name}: "
            + "; ".join(update.changed_fields)
        )
    print(f"Migración de stock: {stock_path}")

    if args.skip_clients:
        return

    last_date = read_last_service_date(migration_dir)
    vehicles, services, skipped = parse_clients_sheet(
        workbook["CLIENTES 2026"], last_date
    )
    clients_sql = generate_clients_migration(
        vehicles, services, skipped, excel_path.name, "V18"
    )
    clients_path = write_migration(
        migration_dir,
        "V18",
        "seed_new_vehicle_services_20261203",
        clients_sql,
    )

    print(f"Último service en migraciones: {last_date.isoformat()}")
    print(f"Vehículos nuevos/actualizados: {len(vehicles)}")
    print(f"Services nuevos: {len(services)}")
    for row, description in skipped:
        print(f"  - Fila {row} ({description}) omitida: sin patente")
    print(f"Migración de clientes: {clients_path}")


if __name__ == "__main__":
    main()

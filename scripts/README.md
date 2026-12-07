# Scripts de importación

## `excel_to_sql.py`

Genera las migraciones Flyway de sincronización a partir del Excel actualizado.

El script no crea ni elimina productos. Solo actualiza:

- `local_stock`
- `warehouse_stock`
- `list_price`
- `category_id` (solo si el Excel cambió la categoría)

Tampoco renombra kits ni modifica la descripción de sus componentes.

### Instalación

```bash
python3 -m venv .venv
.venv/bin/pip install -r scripts/requirements.txt
```

### Uso

Desde la raíz del repositorio:

```bash
.venv/bin/python scripts/excel_to_sql.py "STOCK MP ESCRITORIO actualiz.xlsx"
```

Genera:

- `backend/src/main/resources/db/migration/V17__sync_product_stock_from_excel_20261203.sql`
- `backend/src/main/resources/db/migration/V18__seed_new_vehicle_services_20261203.sql`

El Excel no se versiona porque contiene datos personales de clientes.

### Reglas aplicadas

- `STOCK MP`: la columna `MOSTRADOR` es stock local, `DEPOSITO` es stock de
  depósito y `PUBLICO` es el precio de lista.
- `FCI-1650/1880` se mantiene separado en dos productos: `FCI-1650` y
  `FCI-1880`.
- Las lámparas se identifican por el código (`AH-####` / `AS-####`) y
  conservan el nombre que ya tienen en la base.
- Los kits se matchean por el nombre base, sin la descripción entre paréntesis.
- Los aceites y accesorios se matchean por nombre normalizado y marca.
- `x0`, `X0` y las celdas vacías se interpretan como 0.
- Los precios en blanco conservan el precio actual.
- `CLIENTES 2026` solo agrega services posteriores al último importado.
  Las filas sin patente se omiten y se informan por consola.

## `generate_shelf_order.py`

Genera la migración del orden físico de estantes (`sort_order`) a partir del
orden de las filas de la hoja `STOCK MP`.

Solo ordena los productos de la primera hoja: filtros, lámparas y kits. El
resto de las categorías queda con `sort_order` en `NULL` y se sigue ordenando
por nombre. No modifica migraciones existentes.

### Uso

Desde la raíz del repositorio, con el mismo entorno virtual:

```bash
.venv/bin/python scripts/generate_shelf_order.py "STOCK MP ESCRITORIO actualiz.xlsx"
```

Genera:

- `backend/src/main/resources/db/migration/V19__add_product_shelf_order.sql`

La migración es la única fuente del orden: el redeploy no depende del Excel.
Si cambia el orden de los estantes, se puede reordenar desde la aplicación
(botón "Ordenar" en Inventario) sin volver a generar la migración.

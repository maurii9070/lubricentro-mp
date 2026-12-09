# Auditoría Integral de Frontend (`frontend/src`) — Ordenada por Prioridad

## Contexto técnico verificado

- **Preset / Base shadcn/ui**: `style: "base-nova"` sobre **`@base-ui/react`** (`base`, no Radix), Tailwind CSS v4 (`@tailwindcss/vite`), iconos `lucide-react`, `rsc: false`, alias `@/`.
- **Primitivos instalados en `src/components/ui/`**: `alert-dialog`, `badge`, `button`, `card`, `checkbox`, `command`, `dialog`, `input`, `input-group`, `label`, `popover`, `progress`, `select`, `separator`, `sheet`, `sonner`, `switch`, `table`, `tabs`, `textarea`, `tooltip` + 2 custom (`currency-input`, `table-pagination`).
- **Primitivos estándar de shadcn/ui faltantes que hoy se están replicando a mano**: `field` (`FieldGroup`/`Field`/`FieldLabel`/`FieldDescription`/`FieldError`), `empty`, `skeleton`, `spinner`, `alert`, `toggle-group`, `collapsible` (y opcionalmente `sidebar` / `dropdown-menu`).
- **Restricción contractual**: Todas las recomendaciones mantienen 100% intactos los endpoints y DTOs actuales de `src/api/*` y `src/types/*`.

---

## 🔴 Prioridad 1: Crítico (Bugs reales, estado engañoso y bloqueos operativos)

### 1.1 Cierre de Caja: error al cambiar de fecha deja visible el reporte del día anterior
- **Módulo**: Cierre de Caja
- **Archivo**: `frontend/src/pages/DailyClosingPage.tsx` (L160–L172, L281–L285)
- **Por qué afecta al usuario**: Si falla `loadReport()` al cambiar de fecha, `setReport` no se limpia en el `catch`, dejando en pantalla los datos del día anterior bajo la fecha nueva. El cajero puede leer, imprimir o enviar por WhatsApp el cierre equivocado. Además, si falla en la carga inicial muestra `"Sin datos."` sin botón para reintentar.
- **Solución recomendada**: Limpiar el error previo y evitar race conditions (`active` flag / `AbortController`); ante error, setear `report` a `null` y mostrar un `<Alert variant="destructive">` con botón "Reintentar". Usar `Skeleton` en `loading`.

### 1.2 Cierre de Caja: limpiar el input de fecha dispara error 400 inmediato
- **Módulo**: Cierre de Caja
- **Archivo**: `frontend/src/pages/DailyClosingPage.tsx` (L160–L177, L246–L279)
- **Por qué afecta al usuario**: Si el operador presiona "Borrar" en el selector `type="date"` del navegador, `date` pasa a `""` y el `useEffect` dispara `GET /reports/daily-closing?date=` generando un error del backend.
- **Solución recomendada**: Agregar guard `if (!date) return;` en `loadReport` (o restaurar `todayIso()`).

### 1.3 Mostrador (POS): pago único no se auto-actualiza y cambiar de `CREDIT` a otro medio deja el 20% sobrante
- **Módulo**: Mostrador / Ventas (POS)
- **Archivo**: `frontend/src/store/usePosStore.ts` (L113–L289) y `frontend/src/components/pos/PaymentSummaryCard.tsx` (L234–L250)
- **Por qué afecta al usuario**:
  - `payments` arranca con `amount: 0`, obligando a hacer clic en **"Completar"** en el 100% de las ventas y cada vez que se agrega o edita un ítem.
  - **Bug**: cambiar un medio de pago **a** `CREDIT` recalcula el monto con el +20%, pero cambiarlo **de `CREDIT` a `CASH`/`DEBIT`/`TRANSFER`/`QR`** NO recalcula el monto, dejando el 20% sobrante cargado y trabando el cobro con "Sobran $X".
- **Solución recomendada**: Sincronizar automáticamente `payments[0].amount` con `chargedTotal` cuando hay un único pago no dividido (en `addItem`, `removeItem`, `updateItemQuantity`, `updateItemUnitPrice`, `setOperationType`, `setBaseTotal`, `resetBaseTotal` y `updatePayment` en ambos sentidos de `CREDIT`). Al agregar un segundo pago (`addPayment`), precargar el saldo faltante si `difference > 0`.

### 1.4 Mostrador (POS): error silencioso al cargar tambores abiertos bloquea venta de aceites sueltos
- **Módulo**: Mostrador / Ventas (POS)
- **Archivo**: `frontend/src/pages/PosPage.tsx` (L69–L75)
- **Por qué afecta al usuario**: `.catch(() => { /* ignore */ })` silencia fallos de red. Si falla, todos los aceites de tambor aparecen en el buscador como **"Sin tambor abierto"** y bloqueados, sin que el operador sepa que fue un error de conexión.
- **Solución recomendada**: Guardar estado `drumsError` / `drumsLoading` y mostrar un `<Alert variant="destructive">` discreto con botón "Reintentar" si falla la carga de tambores.

### 1.5 Mostrador (POS) / Vehículos: `NewVehicleDialog` ignora `initialPlate` al abrirse
- **Módulo**: Mostrador / Vehículos
- **Archivo**: `frontend/src/components/vehicles/NewVehicleDialog.tsx` (L26) y `frontend/src/components/pos/VehicleServicePanel.tsx` (L147)
- **Por qué afecta al usuario**: `VehicleServicePanel` pasa `initialPlate={plateInput}`, pero `NewVehicleDialog` solo lo usa en `useState(initialPlate)` sin `useEffect` al abrir. La patente que el operador acaba de buscar y no encontró nunca se precarga y debe tipearse de nuevo.
- **Solución recomendada**: Agregar `useEffect` en `NewVehicleDialog` que sincronice `licensePlate` con `normalizePlate(initialPlate)` cada vez que `open` pasa a `true`.

### 1.6 Panel y Tambores: `AlertDialog` de cierre de tambor no se cierra ni bloquea re-clics
- **Módulo**: Panel y Tambores
- **Archivo**: `frontend/src/components/oil-drums/OilDrumCard.tsx` (L68–L101) y `frontend/src/components/ui/alert-dialog.tsx` (L142–L153)
- **Por qué afecta al usuario**: En Base UI, `AlertDialogAction` es un `<Button>` común que no cierra el diálogo automáticamente. Como `OilDrumCard` usa `<AlertDialog>` no controlado y `onClose` es `async` sin `await` ni estado `closing`, al pulsar "Confirmar" el diálogo queda abierto sin spinner (permitiendo doble clic) y si la API falla borra las notas escritas.
- **Solución recomendada**: Controlar `AlertDialog` con `open`/`onOpenChange`, esperar `await onClose(...)` con estado `closing` (`disabled` + `<Spinner />`) y cerrar/limpiar `notes` solo si la promesa resuelve.

### 1.7 Panel y Tambores: flash de estados vacíos falsos durante la carga inicial
- **Módulo**: Panel y Tambores
- **Archivo**: `frontend/src/pages/DashboardPage.tsx` (L232–L274)
- **Por qué afecta al usuario**: Mientras `loading === true`, se muestran las cards de **"No hay tambores de aceite abiertos"** y **"No hay alertas de stock en este momento"** porque solo chequean `.length === 0`. Además, si `loadData()` falla no hay estado de error ni botón "Reintentar", dejando esos mensajes vacíos falsos en pantalla.
- **Solución recomendada**: Renderizar `Skeleton` mientras `loading === true` y `<Alert variant="destructive">` con "Reintentar" si falla `loadData()`.

### 1.8 Inventario / Vehículos: Sheets de historial arrastran datos del registro anterior y ocultan errores
- **Módulo**: Inventario y Vehículos
- **Archivos**: `frontend/src/components/inventory/StockMovementsSheet.tsx` (L123–L141) y `frontend/src/components/vehicles/VehicleHistorySheet.tsx` (L56–L79, L129–L135)
- **Por qué afecta al usuario**: Al abrir el historial del producto/vehículo B después del A, el estado previo no se limpia al iniciar la carga (y si falla el request, muestra datos del registro A como si fueran de B o muestra empty state falso). En `VehicleHistorySheet`, el botón "Copiar Ficha" sigue habilitado mientras carga.
- **Solución recomendada**: Limpiar `setMovements([])` / `setHistory([])` y `setError(null)` al abrir, deshabilitar acciones durante `loading`, mostrar `Skeleton` en carga y `Alert` con "Reintentar" ante error.

### 1.9 Vehículos: bug en `serviceSummary` duplica la lista de ítems al copiar ficha
- **Módulo**: Vehículos
- **Archivo**: `frontend/src/components/vehicles/VehicleHistorySheet.tsx` (L42–L50)
- **Por qué afecta al usuario**: Al copiar la ficha al portapapeles, imprime dos líneas consecutivas con el mismo contenido: `Filtros/Ítems: ${items}` y `Aceite y repuestos: ${items}`.
- **Solución recomendada**: Unificar en una sola línea `Ítems / Repuestos:`, renombrar el botón superior a "Copiar última ficha" y agregar botón de copiar por tarjeta de service.

### 1.10 Transversal: falta manejo visible de errores con recuperación ("Reintentar") en todas las pantallas
- **Módulo**: Transversal
- **Archivos**: `DashboardPage.tsx`, `InventoryPage.tsx`, `VehiclesPage.tsx`, `DailyClosingPage.tsx`, `StockMovementsSheet.tsx`, `VehicleHistorySheet.tsx`
- **Por qué afecta al usuario**: Ninguna pantalla ni Sheet guarda estado `error` visible. Ante un corte de red o error del backend, solo aparece un toast pasajero y la UI muestra estados vacíos engañosos sin forma de reintentar sin recargar la página.
- **Solución recomendada**: Incorporar estado `error` en cada vista/Sheet y renderizar `<Alert variant="destructive">` con botón "Reintentar".

---

## 🟡 Prioridad 2: Mejora UX (Velocidad operativa, flujos, formularios y estados faltantes)

### 2.1 Mostrador (POS): búsqueda de productos sin atajo, sin consolidar duplicados y silenciosa con ítems bloqueados
- **Archivo**: `frontend/src/components/pos/ProductSearchBox.tsx` (L93–L178), `frontend/src/store/usePosStore.ts` (L140–L151)
- **Por qué afecta al usuario**:
  - Requiere múltiples clics por cada producto de un service (click botón -> escribir -> seleccionar -> se cierra -> repetir).
  - Agregar el mismo producto 2 veces crea filas duplicadas en lugar de sumar cantidad.
  - Hacer clic en un aceite sin tambor abierto ([L130–L132](frontend/src/components/pos/ProductSearchBox.tsx)) no hace nada ni avisa; los productos sin stock local (`localStock === 0`) no se destacan; y con `< 2` caracteres el `CommandList` queda en blanco (0px).
- **Solución recomendada**: Atajo de teclado (`F2` o `/` fuera de inputs) para abrir búsqueda; `disabled={isDrumOil && !hasDrum}` en `CommandItem`; destacar stock `0` en mostrador; consolidar duplicados por `productId` en `addItem`; mostrar mensaje guía con `< 2` caracteres y error inline en `CommandList`.

### 2.2 Mostrador (POS): búsqueda de vehículo solo por patente exacta y sin acceso al historial de services
- **Archivo**: `frontend/src/components/pos/VehicleServicePanel.tsx` (L49–L152)
- **Por qué afecta al usuario**: Obliga a escribir la patente exacta (`getVehicleByLicensePlate`) aunque `searchVehicles(term)` ya existe en `vehicleApi.ts`. Tampoco permite ver el historial de services previos del vehículo seleccionado sin salir de Mostrador.
- **Solución recomendada**: Reemplazar por búsqueda predictiva (`Popover` + `Command` con `searchVehicles`) + botón directo "Crear vehículo '{term}'" si no hay resultados, y agregar botón "Ver historial" junto al vehículo seleccionado reutilizando `VehicleHistorySheet`.

### 2.3 Mostrador (POS): edición de cantidades incómoda, sin validación previa ni alerta de exceso en tambor
- **Archivo**: `frontend/src/components/pos/CartItemsTable.tsx` (L63–L73) y `frontend/src/pages/PosPage.tsx` (L143–L158)
- **Por qué afecta al usuario**: `Number(event.target.value)` convierte el campo vacío en `0`, dificultando tipear cantidades; no advierte si se piden más litros que `drumRemainingLiters`; y `handleConfirm` no valida `quantity > 0` antes de abrir `ReviewSaleDialog`.
- **Solución recomendada**: Control numérico con estado draft o stepper `- / +`, advertencia inline si `quantity > drumRemainingLiters`, y validación `quantity > 0` antes de abrir `ReviewSaleDialog`.

### 2.4 Mostrador (POS): sin botón "Limpiar venta", CTA deshabilitado sin explicar por qué y diálogo manual sin validación
- **Archivos**: `frontend/src/pages/PosPage.tsx` (L212–L247), `frontend/src/components/pos/PaymentSummaryCard.tsx` (L82–L87), `frontend/src/components/pos/ProductSearchBox.tsx` (L80–L88, L220)
- **Por qué afecta al usuario**: No existe forma rápida de descartar un carrito a medio cargar; "Revisar operación" se deshabilita sin indicar qué falta (ej. seleccionar vehículo); y en el diálogo de ítem manual pulsar "Agregar" con campos vacíos hace `return` silencioso.
- **Solución recomendada**: Agregar botón "Limpiar venta" (con `AlertDialog` si hay ítems); mostrar pista clara debajo del CTA cuando falte vehículo o ítems; envolver diálogo manual en `<form onSubmit>` con `Field data-invalid` + `FieldError`.

### 2.5 Mostrador (POS): `ReviewSaleDialog` con fecha ISO cruda y `ReceiptDialog` sin copiar/fecha
- **Archivos**: `frontend/src/components/pos/ReviewSaleDialog.tsx` (L96) y `frontend/src/components/pos/ReceiptDialog.tsx` (L148–L150)
- **Por qué afecta al usuario**: En revisión se muestra `2026-12-08T21:18` sin formatear; en `ReceiptDialog` falta fecha/hora y un botón "Copiar comprobante" (y "Copiar ficha de service" si aplica) para enviar por WhatsApp.
- **Solución recomendada**: Formatear con `formatDateTime` de `@/lib/closing`, mostrar fecha en `ReceiptDialog` y agregar botones de copiado.

### 2.6 Inventario: `ReorderProductsDialog` inutilizable a escala
- **Archivo**: `frontend/src/components/inventory/ReorderProductsDialog.tsx` (L46–L131)
- **Por qué afecta al usuario**: Mover un producto del puesto #120 al #5 requiere 115 clics en la flecha "Subir". No tiene buscador interno ni aviso de cambios sin guardar.
- **Solución recomendada**: Agregar buscador interno para ubicar/resaltar un producto, edición directa del número de posición `#N` (o drag-and-drop liviano), `aria-label` en flechas e indicador de cambios pendientes.

### 2.7 Inventario: `TransferStockDialog` siempre arranca en `WAREHOUSE` y no tiene botón "Todo"
- **Archivo**: `frontend/src/components/inventory/TransferStockDialog.tsx` (L48–L53, L124–L148)
- **Por qué afecta al usuario**: Si `warehouseStock === 0 && localStock > 0`, abre sugiriendo "Depósito → Mostrador (Disponible: 0)". Además permite enviar `quantity > available` recién mostrando error por toast.
- **Solución recomendada**: Elegir por defecto `'WAREHOUSE'` si `warehouseStock > 0`, si no `'LOCAL'`; deshabilitar submit si `quantity <= 0 || quantity > available` con error inline; agregar botón rápido "Todo ({available})".

### 2.8 Inventario: sin botón "Limpiar filtros", sin `CurrencyInput` en precios y formularios sin `<form onSubmit>`
- **Archivos**: `InventoryPage.tsx` (L175–L251), `ProductFormDialog.tsx` (L186–L229), `PurchaseEntryDialog.tsx` (L102–L109), `TransferStockDialog.tsx`, `ManualAdjustmentDialog.tsx`, `OpenOilDrumDialog.tsx`, `NewVehicleDialog.tsx`, `EditVehicleDialog.tsx`
- **Por qué afecta al usuario**: Resetear filtros en Inventario requiere limpiar 4 controles uno por uno; `ProductFormDialog` usa `<Input type="number">` en precios en vez de `CurrencyInput` (con el problema del `0` al borrar); `PurchaseEntryDialog` no muestra el stock actual del producto; y ningún diálogo permite enviar con Enter.
- **Solución recomendada**: Agregar "Limpiar filtros" y botón "×" en buscador (`InputGroup`); usar `CurrencyInput` en `ProductFormDialog`; mostrar stock actual en `PurchaseEntryDialog`; envolver todos los diálogos en `<form onSubmit>` con validación inline `Field`.

### 2.9 Inventario: inconsistencia con productos `tracksStock: false` y `OPEN_DRUM` a ciegas
- **Archivos**: `frontend/src/components/inventory/InventoryTable.tsx` (L74–L105, L123–L182) y `frontend/src/components/inventory/ManualAdjustmentDialog.tsx` (L177–L180)
- **Por qué afecta al usuario**: Productos con `tracksStock === false` muestran `0` en rojo y mantienen habilitadas las acciones de compra/ajuste. Aceites sueltos se pintan en rojo aunque no entren en alertas. En `ManualAdjustmentDialog`, al elegir `OPEN_DRUM` no se muestran los litros actuales del tambor.
- **Solución recomendada**: Mostrar `"—"` en stock y deshabilitar acciones de stock si `!tracksStock`; no pintar aceites sueltos como stock bajo; mostrar litros actuales del tambor al ajustar `OPEN_DRUM`.

### 2.10 Vehículos: búsqueda no incluye dueño ni teléfono, y sin acceso directo a "Nuevo service"
- **Archivos**: `frontend/src/pages/VehiclesPage.tsx` (L60–L70), `frontend/src/components/vehicles/VehiclesTable.tsx` (L49–L60)
- **Por qué afecta al usuario**: Buscar por nombre de cliente o teléfono devuelve 0 resultados aunque esas columnas estén visibles. Para iniciar un service desde el padrón hay que ir manualmente a Mostrador y buscar la patente otra vez.
- **Solución recomendada**: Incluir `ownerName` y `phone` en el filtro local (con botón limpiar en `InputGroup`) y agregar acción "Nuevo service" que precargue `usePosStore` (`operationType: 'SERVICE'`, `selectedVehicle`) y navegue a `/mostrador`.

### 2.11 Panel y Tambores: alertas sin navegación filtrada, KPIs sin desglose y botón "Abrir Tambor" sin loading
- **Archivo**: `frontend/src/pages/DashboardPage.tsx` (L71–L83, L186–L218, L229, L263, L370–L413)
- **Por qué afecta al usuario**: "Ir a Inventario" no activa el filtro de stock bajo; "Abrir Tambor Nuevo" hace `listProducts()` sin ponerse `disabled` ni mostrar `Spinner`; los KPIs no muestran el desglose `X ventas · Y services`. En `OpenOilDrumDialog`, `capacity` numérico no se puede borrar cómodamente y si hay 1 solo aceite disponible obliga a seleccionarlo igual.
- **Solución recomendada**: Navegar con `?lowStock=1` hacia Inventario; agregar estado `loadingProducts` con `Spinner` al botón; mostrar desglose en KPI de operaciones; mejorar `OpenOilDrumDialog` (string editable + preselección si hay 1 opción).

### 2.12 Cierre de Caja: navegación de fechas lenta, sin ver detalle de operación y medios en `$0` ocultos
- **Archivos**: `frontend/src/pages/DailyClosingPage.tsx` (L206–L242, L246–L279, L333–L347) y `frontend/src/components/closing/ClosingSalesTable.tsx` (L53–L78)
- **Por qué afecta al usuario**: Cambiar de día exige abrir el date picker; no se puede inspeccionar el detalle completo de una venta (ítems/precios/km) antes de anularla; los medios de pago en `$0` desaparecen en pantalla pero sí salen en WhatsApp; el botón de WhatsApp no cambia visualmente a "Copiado".
- **Solución recomendada**: Botones rápidos `‹ Ayer / Hoy / ›`, `ToggleGroup` para filtro de turno (1 clic), botón `Eye` para ver detalle de operación (datos ya presentes en `operation`), mostrar medios en `$0` atenuados y feedback transitorio `<Check /> Copiado` por 2s.

### 2.13 Layout / Navegación: carrito POS oculto al cambiar de vista, turno duplicado y sin ruta fallback
- **Archivos**: `MainLayout.tsx` (L18–L99), `PosPage.tsx` (L230–L245), `App.tsx` (L14–L22), `useAppStore.ts` (L11–L19)
- **Por qué afecta al usuario**: No hay badge indicando ítems pendientes en Mostrador al navegar a otra sección; el selector de turno está duplicado en Sidebar y POS; URLs inválidas muestran `<main>` vacío; recargar (F5) pisa un cambio manual de turno.
- **Solución recomendada**: Badge con `items.length` en el ítem "Mostrador / Ventas" del `MainLayout`; quitar selector duplicado de `PosPage`; agregar `<Route path="*" element={<Navigate to="/" replace />} />`; persistir turno manual en `sessionStorage`.

### 2.14 Transversal: `Skeleton`, `Spinner` y `Empty` diferenciados en todas las vistas
- **Archivos**: Todas las páginas (`DashboardPage`, `InventoryPage`, `VehiclesPage`, `DailyClosingPage`), `InventoryTable`, `VehiclesTable`, `CartItemsTable`, `StockMovementsSheet`, `VehicleHistorySheet`
- **Por qué afecta al usuario**: Hoy todas las cargas muestran texto `"Cargando..."` / `"..."`, los botones en submit no muestran `<Spinner />`, y no se diferencia entre "sin datos" y "sin coincidencias de filtro" (con botón "Limpiar filtros").
- **Solución recomendada**: Instalar y usar `Skeleton`, `Spinner` y `Empty` de shadcn/ui en todas las vistas.

---

## 🟢 Prioridad 3: Detalle visual (Consistencia `shadcn/ui`, responsive, accesibilidad y limpieza)

### 3.1 Omisión de `<SelectGroup>` en todos los `<SelectContent>` de la app
- **Archivos**: `DashboardPage.tsx`, `InventoryPage.tsx`, `DailyClosingPage.tsx`, `PaymentSummaryCard.tsx`, `ProductFormDialog.tsx`, `PurchaseEntryDialog.tsx`, `TransferStockDialog.tsx`, `ManualAdjustmentDialog.tsx`, `StockMovementsSheet.tsx`, `table-pagination.tsx`
- **Por qué afecta al usuario**: Viola `composition.md` y elimina el padding `p-1` definido en `SelectGroup` (`select.tsx` L12), haciendo que las opciones toquen el borde del popover.
- **Solución recomendada**: Envolver todos los `<SelectItem>` en `<SelectGroup>`.

### 3.2 Controles HTML nativos y markup manual donde existen primitivos `shadcn/ui`
- **Archivos**:
  - `OpenOilDrumDialog.tsx` (L70): `<select>` nativo -> `<Select>` + `<SelectGroup>`.
  - `PosPage.tsx` (L223): `<input type="datetime-local">` -> `<Input>`.
  - `PaymentSummaryCard.tsx` (L134): `<input type="checkbox">` -> `<Checkbox>` instalado.
  - `OilDrumCard.tsx` (L50–L55): barra de progreso manual -> `<Progress>` instalado.
  - `MainLayout.tsx` (L56–L73), `OpenOilDrumDialog.tsx` (L92–L104), `ManualAdjustmentDialog.tsx` (L143–L160): botones en bucle -> `<ToggleGroup>` + `<ToggleGroupItem>`.
  - `DashboardPage.tsx` (L349): acordeón manual sin `aria-expanded` -> `<Collapsible>`.
  - `PaymentSummaryCard.tsx`, `VehicleServicePanel.tsx`, `VehicleHistorySheet.tsx`, `DailyClosingPage.tsx`: `div` con borde en vez de `<Card>`; `border-t`/`border-b` en vez de `<Separator />`; banners manuales en vez de `<Alert>`.
  - `ProductFormDialog.tsx` (L232) e `InventoryPage.tsx` (L241): `Switch` sin `Field` + `Label htmlFor`.

### 3.3 Violaciones de reglas de estilo `shadcn/ui` y `AGENTS.md`
- **`space-y-*` / `space-x-*` en vez de `flex flex-col gap-*`**: Presente en las 5 páginas y la mayoría de diálogos/paneles.
- **Valores arbitrarios Tailwind `[...]`** (prohibidos en `AGENTS.md`):
  - `PosPage.tsx` (L249): `lg:grid-cols-[1fr_360px]` -> `lg:grid-cols-12` (`lg:col-span-8` / `lg:col-span-4`) y quitar `lg:mt-16` (usar `lg:sticky lg:top-6`).
  - `ProductSearchBox.tsx` (L101): `w-[420px] max-w-[calc(100vw-2rem)]` -> clases estándar (`w-96 max-w-full`).
  - `ReorderProductsDialog.tsx` (L86): `max-h-[60vh]` -> `max-h-96`.
- **Colores crudos de Tailwind y `dark:` manuales**: `bg-emerald-500`, `bg-amber-100`, `text-red-600`, `text-amber-700 dark:text-amber-300`, `bg-emerald-50 dark:bg-emerald-950`, y badges en `src/lib/stockMovements.ts` (L196–L214) -> definir variables semánticas (`--success`, `--warning`, `--info`) en `src/index.css`.
- **Concatenación manual de clases en vez de `cn()`**: `MainLayout.tsx` (L87), `OilDrumCard.tsx` (L52), `PaymentSummaryCard.tsx` (L127, L258), `InventoryTable.tsx` (L100), `ManualAdjustmentDialog.tsx` (L185), `StockMovementsSheet.tsx` (L106, L264).
- **Alturas de controles desparejas**: `DashboardPage`, `InventoryPage` y `VehiclesPage` fuerzan `h-9` cuando el preset `base-nova` estandariza todos los controles en `h-8`.

### 3.4 Iconos, etiquetas, accesibilidad y detalles de layout/responsive
- **Doble `+` en botón**: `VehiclesPage.tsx` (L102–L105) renderiza `<Plus /> + Nuevo Vehículo`.
- **Símbolos tipográficos `✕` y `+` en vez de `lucide-react`**: `CartItemsTable.tsx` (L93), `PaymentSummaryCard.tsx` (L164, L203), `ProductSearchBox.tsx` (L181), `InventoryPage.tsx` (L171).
- **Iconos en `<Button>` sin `data-icon` y con `className="size-4"` explícito**: `DailyClosingPage`, `InventoryPage`, `InventoryTable`, `VehiclesPage`, `VehiclesTable`, `ManualAdjustmentDialog`, `ReorderProductsDialog`, `ClosingSalesTable`, `table-pagination.tsx`.
- **Botones de solo icono sin `aria-label`**: `InventoryTable.tsx` (5 botones), `ClosingSalesTable.tsx` (anular), `ReorderProductsDialog.tsx` (subir/bajar).
- **Anulación sin `variant="destructive"`**: `DailyClosingPage.tsx` (L477) usa botón primario para una acción destructiva irreversible.
- **Encabezados duplicados en `DailyClosingPage.tsx`** (L225 y L288) repitiendo el conteo de operaciones en pantalla -> reservar el membrete para `hidden print:block`.
- **`CommandItem` desplazado en `ProductSearchBox.tsx`** (L135–L170): `command.tsx` (L165) agrega un `CheckIcon` invisible con `ml-auto` que corre la columna de stock hacia la izquierda.
- **Responsive**:
  - `MainLayout.tsx`: sidebar no es `sticky top-0 h-dvh` en desktop y en mobile ocupa demasiado alto fijo.
  - `InventoryPage.tsx` (L175): barra de 4 filtros sin `flex-wrap` comprime el buscador en `md:`.
  - `VehicleServicePanel.tsx` (L73): fila de patente sin `flex-wrap` desborda en móvil.
  - `DashboardPage.tsx` (L222, L256): encabezados de sección sin `flex-col sm:flex-row`.
  - `CartItemsTable.tsx` (L32): `<Table>` sin `<div className="rounded-md border bg-background">`.
- **Tema de `sonner.tsx`**: llama a `useTheme()` de `next-themes` sin `<ThemeProvider>`, renderizando toasts oscuros en PCs con SO oscuro -> fijar `theme="light"`.
- **`CurrencyInput`**: `onFocus` + `select()` es cancelado por `mouseup` al hacer click (cursor queda detrás del `0`), y no acepta `aria-invalid`.
- **Código muerto y duplicación**: eliminar `src/App.css` (184 líneas sin usar) y assets del template Vite (`hero.png`, `react.svg`, `vite.svg`); centralizar `currencyFormatter`, `paymentLabels`, `shiftLabels`, `operationLabels` y `normalizePlate` en `src/lib/`.

---

## Decisiones Aprobadas

1. **Alcance**: Ejecutar las **3 fases completas**, de forma incremental por bloques chicos.
2. **Tokens semánticos**: Agregar variables `--success`, `--warning` e `--info` (con sus `-foreground`) en `frontend/src/index.css` para eliminar colores crudos.
3. **Tema de toasts (`sonner`)**: Fijar `theme="light"` en `frontend/src/components/ui/sonner.tsx`.
4. **Activar/desactivar productos**: Mantener `activateProduct`/`deactivateProduct` fuera de alcance por ahora.

---

## Plan de Implementación por Fases (Checklist Incremental)

### Fase 1 — Corrección de bugs reales y fricciones críticas de operación diaria

#### Bloque 1A — POS: Store, pagos y carrito (`usePosStore`, `PosPage`, `PaymentSummaryCard`, `CartItemsTable`)
- [x] Auto-sincronizar `payments[0].amount` con `chargedTotal` cuando hay un único pago no dividido (incluyendo cambio ida y vuelta `CREDIT ↔ otros medios`).
- [x] Autocompletar el saldo faltante al agregar un segundo medio de pago (`addPayment`).
- [x] Consolidar ítems duplicados por `productId` en `addItem` (incrementando cantidad en vez de duplicar filas).
- [x] Mejorar edición de cantidades en `CartItemsTable` (estado draft / stepper `- / +`), validar `quantity > 0` antes de abrir `ReviewSaleDialog` y advertir si `quantity > drumRemainingLiters`.
- [x] Agregar botón "Limpiar venta" en `PosPage` (con `AlertDialog` si hay ítems) y mostrar pista clara debajo del CTA cuando falte vehículo o ítems.
- [x] Manejar error real de `listOpenOilDrums()` en `PosPage` con `<Alert variant="destructive">` y botón "Reintentar" (quitar `.catch` silencioso).

#### Bloque 1B — POS: Buscador, vehículos, revisión y comprobante (`ProductSearchBox`, `VehicleServicePanel`, `NewVehicleDialog`, `ReviewSaleDialog`, `ReceiptDialog`)
- [x] Corregir `NewVehicleDialog.tsx` agregando `useEffect` para sincronizar `initialPlate` al abrir.
- [x] Convertir `VehicleServicePanel.tsx` en búsqueda predictiva (`Popover` + `Command` con `searchVehicles` existente) + botón directo para crear vehículo con el texto buscado + botón "Ver historial" reutilizando `VehicleHistorySheet`.
- [x] En `ProductSearchBox.tsx`: deshabilitar `CommandItem` sin tambor abierto, destacar stock `0` en mostrador, mostrar guía con `< 2` caracteres / error inline, y agregar `<form onSubmit>` + validación visible en el diálogo de ítem manual.
- [x] Formatear `operationDate` en `ReviewSaleDialog.tsx` con `formatDateTime`, y agregar fecha/hora + botones "Copiar comprobante" / "Copiar ficha de service" en `ReceiptDialog.tsx`.

#### Bloque 1C — Tambores, Cierre de Caja, Inventario y Vehículos (bugs críticos)
- [x] Controlar `AlertDialog` de cierre en `OilDrumCard.tsx` con estado `closing` + `Spinner`, esperando `await onClose(...)` y cerrando solo en éxito.
- [x] En `DailyClosingPage.tsx`: evitar mostrar el reporte del día anterior ante error (limpiar `report` y mostrar error con "Reintentar"), agregar guard `!date`, botones rápidos `‹ Ayer / Hoy / ›`, feedback "Copiado" y `variant="destructive"` en anulación.
- [x] Corregir bug de líneas duplicadas en `serviceSummary` de `VehicleHistorySheet.tsx`, renombrar a "Copiar última ficha" y sumar botón de copiar por tarjeta.
- [x] Limpiar estado stale al abrir `StockMovementsSheet.tsx` y `VehicleHistorySheet.tsx`, y agregar estado de error con "Reintentar".
- [x] En `VehiclesPage.tsx`: arreglar doble `+` en botón "Nuevo vehículo" e incluir `ownerName` y `phone` en la búsqueda.
- [x] En `TransferStockDialog.tsx`: elegir origen por defecto inteligente (`WAREHOUSE` si `warehouseStock > 0`, si no `LOCAL`), deshabilitar submit si `quantity > available` y agregar botón rápido "Todo ({available})".

---

### Fase 2 — Estándares shadcn/ui (`base-nova`), primitivos faltantes y estados completos

#### Bloque 2A — Instalación de primitivos y tokens base
- [x] Instalar vía CLI en `frontend/`: `npx shadcn@latest add field empty skeleton spinner alert toggle-group collapsible`.
- [x] Definir variables semánticas `--success`, `--warning`, `--info` (y sus `-foreground`) en `frontend/src/index.css`.
- [x] Fijar `theme="light"` en `frontend/src/components/ui/sonner.tsx`.
- [x] Mejorar `frontend/src/components/ui/currency-input.tsx` (soporte `aria-invalid` y selección limpia al clic de mouse).
- [x] Centralizar helpers duplicados (`currencyFormatter`, `paymentLabels`, `shiftLabels`, `operationLabels`, `normalizePlate`) en `src/lib/` y eliminar `src/App.css` + assets sin uso del template Vite.

#### Bloque 2B — Estandarización de componentes y formularios (Panel, POS y Cierre)
- [x] Envolver todos los `<SelectItem>` dentro de `<SelectGroup>` en `DashboardPage`, `DailyClosingPage`, `PaymentSummaryCard` y `table-pagination`.
- [x] Reemplazar controles HTML nativos y markup manual: `<select>` -> `Select` (`OpenOilDrumDialog`), `<input type="datetime-local">` -> `Input` (`PosPage`), `<input type="checkbox">` -> `Checkbox` (`PaymentSummaryCard`), barra de progreso manual -> `Progress` (`OilDrumCard`), acordeón -> `Collapsible` (`DashboardPage`), toggles manuales -> `ToggleGroup` (`MainLayout`, `OpenOilDrumDialog`, `DailyClosingPage`).
- [x] Usar `Card`, `Separator` y `Alert` en `PaymentSummaryCard`, `VehicleServicePanel`, `DailyClosingPage` (y dejar membrete duplicado solo para `hidden print:block`).
- [x] Migrar `OpenOilDrumDialog` y `DailyClosingPage` (anulación) a `<form onSubmit>` + `FieldGroup`/`Field` con validación inline.
- [x] Agregar `Skeleton`, `Spinner`, `Alert` con "Reintentar" y `Empty` en `DashboardPage` (eliminando flash de empty states falsos y agregando loading al botón "Abrir Tambor Nuevo") y `DailyClosingPage`.

#### Bloque 2C — Estandarización de componentes y formularios (Inventario y Vehículos)
- [x] Envolver todos los `<SelectItem>` dentro de `<SelectGroup>` en `InventoryPage`, `ProductFormDialog`, `PurchaseEntryDialog`, `TransferStockDialog`, `ManualAdjustmentDialog` y `StockMovementsSheet`.
- [x] Migrar `ProductFormDialog` (usando `CurrencyInput` para precios y `Field` para `Switch`), `PurchaseEntryDialog` (mostrando stock actual), `TransferStockDialog`, `ManualAdjustmentDialog` (usando `ToggleGroup` para Sumar/Restar y mostrando litros si `OPEN_DRUM`), `NewVehicleDialog` y `EditVehicleDialog` a `<form onSubmit>` + `FieldGroup`/`Field`.
- [x] Corregir manejo visual en `InventoryTable` para `tracksStock: false` y aceites sueltos; agregar botón "Limpiar filtros" y `InputGroup` con limpiar en `InventoryPage` y `VehiclesPage`.
- [x] Agregar `Skeleton`, `Spinner`, `Alert` con "Reintentar" y `Empty` diferenciado (sin datos vs. sin coincidencias) en `InventoryPage`, `VehiclesPage`, `StockMovementsSheet` y `VehicleHistorySheet`.

#### Bloque 2D — Barrido final de reglas Tailwind / `shadcn/ui` y accesibilidad
- [x] Reemplazar todos los `space-y-*`/`space-x-*` restantes por `flex flex-col gap-*` / `flex gap-*`.
- [x] Eliminar valores arbitrarios `[...]` (`PosPage`, `ProductSearchBox`, `ReorderProductsDialog`), colores crudos y overrides manuales `dark:`.
- [x] Reemplazar concatenaciones manuales de `className` por `cn()`, unificar alturas de controles a `h-8`, reemplazar símbolos `✕`/`+` por iconos `lucide-react`, usar `data-icon` sin `size-4` en botones, y completar `aria-label` en todos los botones de solo icono (`InventoryTable`, `ClosingSalesTable`, `ReorderProductsDialog`).
- [x] Ajustar `CommandItem` en `ProductSearchBox` para que el `CheckIcon` oculto no desplace la columna de stock, y envolver `CartItemsTable` en borde/card estándar.

---

### Fase 3 — Agilidad operativa y responsive

#### Bloque 3A — Navegación, accesos rápidos y responsive
- [x] En `MainLayout.tsx`: badge de ítems pendientes en Mostrador, eliminar selector de turno duplicado de `PosPage`, sidebar `sticky top-0 h-dvh` en desktop y mejora compacta en mobile; persistir turno manual en `sessionStorage` (`useAppStore.ts`).
- [x] Agregar ruta fallback `*` en `App.tsx`.
- [x] Corregir `flex-wrap` responsive en barra de filtros de `InventoryPage`, buscador de patente en `VehicleServicePanel` y encabezados de sección en `DashboardPage`.
- [x] Conectar flujos entre módulos: `?lowStock=1` desde alertas de `DashboardPage` hacia `InventoryPage`, y acción "Nuevo service" desde `VehiclesTable` / `VehicleHistorySheet` hacia `PosPage` precargado.
- [x] Agregar atajo de teclado (`F2` / `/`) para buscador de productos en POS y modal/sheet de detalle rápido de operación (`Eye`) en `ClosingSalesTable` / `DailyClosingPage`.

#### Bloque 3B — Reordenamiento ágil en `ReorderProductsDialog`
- [x] Agregar buscador interno para ubicar/resaltar productos en `ReorderProductsDialog.tsx`.
- [x] Permitir mover directamente a posición `#N` (input numérico + Enter) y mostrar indicador de cambios sin guardar antes de cerrar.

---

## Plan de Verificación (al finalizar cada bloque/fase)

- [ ] `cd frontend && npm run lint` sin errores.
- [ ] `cd frontend && npm run build` sin errores de TypeScript ni Vite.
- [ ] Verificación con `grep` de cero violaciones fuera de `components/ui/` (`space-y-`, `[...]`, `<select`, `<input`, colores crudos, `SelectContent` sin `SelectGroup`).
- [ ] Prueba manual operativa de flujos críticos en Panel, Mostrador (POS), Inventario, Vehículos y Cierre de Caja.

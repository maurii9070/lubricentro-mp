import { useEffect, useMemo, useState } from 'react';

import { cn } from '@/lib/utils';

import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, History, Search, X } from 'lucide-react';

import { getMovementsByProduct } from '@/api/stockMovementApi';
import {
  emptyMovementFilters,
  filterOperations,
  formatMovementDay,
  formatMovementTime,
  formatQuantity,
  groupMovements,
  hasActiveFilters,
  locationLabels,
  movementBadgeClass,
  movementTypeLabels,
} from '@/lib/stockMovements';
import { toast } from 'sonner';

import type {
  LocationFilter,
  MovementFilters,
  MovementTypeFilter,
  StockMovementOperation,
} from '@/lib/stockMovements';
import type { ProductResponse } from '@/types/product';
import type { StockMovementResponse } from '@/types/stockMovement';

interface StockMovementsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductResponse | null;
}

const typeFilterItems = [
  { value: 'ALL', label: 'Todos los tipos' },
  { value: 'PURCHASE_ENTRY', label: 'Compra' },
  { value: 'STOCK_TRANSFER', label: 'Traslado' },
  { value: 'SALE_EXIT', label: 'Venta' },
  { value: 'MANUAL_ADJUSTMENT', label: 'Ajuste manual' },
  { value: 'SALE_CANCELLATION', label: 'Anulación' },
  { value: 'DRUM_OPENING', label: 'Apertura de tambor' },
];

const locationFilterItems = [
  { value: 'ALL', label: 'Todas las ubicaciones' },
  { value: 'LOCAL', label: 'Mostrador' },
  { value: 'WAREHOUSE', label: 'Depósito' },
  { value: 'OPEN_DRUM', label: 'Tambor abierto' },
];

function OperationRow({ operation }: { operation: StockMovementOperation }) {
  if (operation.kind === 'transfer') {
    return (
      <div className="flex items-start gap-3 px-3 py-2.5">
        <span className="w-11 shrink-0 pt-0.5 text-xs tabular-nums text-muted-foreground">
          {formatMovementTime(operation.movementDate)}
        </span>
        <div className="min-w-0 flex-1 flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            <Badge variant="outline" className={movementBadgeClass('STOCK_TRANSFER')}>
              Traslado
            </Badge>
            <span className="font-medium">
              {locationLabels[operation.fromLocation]} → {locationLabels[operation.toLocation]}
            </span>
          </div>
          <p className="text-xs break-words text-muted-foreground">
            {operation.reason ?? 'Sin motivo'}
          </p>
        </div>
        <span className="shrink-0 text-sm font-medium tabular-nums">
          {formatQuantity(operation.quantity, operation.toLocation)}
        </span>
      </div>
    );
  }

  const { movementType, location, quantity, saleId } = operation;
  const positive = quantity > 0;
  const negative = quantity < 0;
  const quantityClass = positive ? 'text-success' : negative ? 'text-destructive' : '';
  const locationDetail =
    location === 'OPEN_DRUM' ? 'Tambor abierto' : `en ${locationLabels[location]}`;

  return (
    <div className="flex items-start gap-3 px-3 py-2.5">
      <span className="w-11 shrink-0 pt-0.5 text-xs tabular-nums text-muted-foreground">
        {formatMovementTime(operation.movementDate)}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <Badge variant="outline" className={movementBadgeClass(movementType)}>
            {movementTypeLabels[movementType] ?? movementType}
          </Badge>
          <span className="font-medium">{locationDetail}</span>
          {saleId != null && <span className="text-xs text-muted-foreground">#{saleId}</span>}
        </div>
        <p className="text-xs break-words text-muted-foreground">{operation.reason ?? 'Sin motivo'}</p>
      </div>
      <span className={cn('shrink-0 text-sm font-medium tabular-nums', quantityClass)}>
        {positive ? '+' : ''}
        {formatQuantity(quantity, location)}
      </span>
    </div>
  );
}

export function StockMovementsSheet({
  open,
  onOpenChange,
  product,
}: StockMovementsSheetProps) {
  const [movements, setMovements] = useState<StockMovementResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [filters, setFilters] = useState<MovementFilters>({ ...emptyMovementFilters });

  useEffect(() => {
    if (open) setFilters({ ...emptyMovementFilters });
    if (!open || !product) return;
    let active = true;
    setMovements([]);
    setError(null);
    setLoading(true);
    void getMovementsByProduct(product.id)
      .then((data) => {
        if (active) setMovements(data);
      })
      .catch((err) => {
        if (active) {
          const message = err instanceof Error ? err.message : 'No se pudo cargar el historial.';
          setError(message);
          toast.error(message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, product, reloadTick]);

  const operations = useMemo(() => groupMovements(movements), [movements]);

  const filteredOperations = useMemo(
    () => filterOperations(operations, filters),
    [operations, filters]
  );
  const filtersActive = hasActiveFilters(filters);
  const invalidDateRange = Boolean(
    filters.fromDate && filters.toDate && filters.fromDate > filters.toDate
  );

  const dayGroups = useMemo(() => {
    const groups = new Map<string, StockMovementOperation[]>();
    for (const operation of filteredOperations) {
      const day = operation.movementDate.slice(0, 10);
      const group = groups.get(day);
      if (group) {
        group.push(operation);
      } else {
        groups.set(day, [operation]);
      }
    }
    return Array.from(groups, ([day, items]) => ({ day, items }));
  }, [filteredOperations]);

  function updateFilters(patch: Partial<MovementFilters>) {
    setFilters((previous) => ({ ...previous, ...patch }));
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-3xl">
        <SheetHeader>
          <SheetTitle>Historial de movimientos</SheetTitle>
          <SheetDescription>
            {product ? `${product.code ?? '-'} — ${product.name}` : 'Producto'}
            {!loading &&
              (filtersActive
                ? ` · ${filteredOperations.length} de ${operations.length} operación(es)`
                : ` · ${operations.length} operación(es)`)}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-3 border-b px-4 pb-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="flex flex-col gap-1">
              <Label htmlFor="history-type-filter" className="text-xs text-muted-foreground">
                Tipo
              </Label>
              <Select
                value={filters.type}
                onValueChange={(value) =>
                  updateFilters({ type: value as MovementTypeFilter })
                }
                items={typeFilterItems}
              >
                <SelectTrigger id="history-type-filter" className="h-8 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {typeFilterItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <Label htmlFor="history-location-filter" className="text-xs text-muted-foreground">
                Ubicación
              </Label>
              <Select
                value={filters.location}
                onValueChange={(value) =>
                  updateFilters({ location: value as LocationFilter })
                }
                items={locationFilterItems}
              >
                <SelectTrigger id="history-location-filter" className="h-8 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {locationFilterItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <Label htmlFor="history-from-date" className="text-xs text-muted-foreground">
                Desde
              </Label>
              <Input
                id="history-from-date"
                type="date"
                className="h-8"
                value={filters.fromDate}
                onChange={(event) => updateFilters({ fromDate: event.target.value })}
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label htmlFor="history-to-date" className="text-xs text-muted-foreground">
                Hasta
              </Label>
              <Input
                id="history-to-date"
                type="date"
                className="h-8"
                value={filters.toDate}
                onChange={(event) => updateFilters({ toDate: event.target.value })}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={cn('text-xs', invalidDateRange ? 'text-destructive' : 'text-muted-foreground')}>
              {invalidDateRange
                ? 'El rango de fechas está invertido: "Desde" es posterior a "Hasta".'
                : `Mostrando ${filteredOperations.length} de ${operations.length} operación(es).`}
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFilters({ ...emptyMovementFilters })}
              disabled={!filtersActive}
            >
              Limpiar filtros
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-auto px-4 pb-4">
          {loading ? (
            <div className="flex flex-col gap-3 pt-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-14 w-full" />
              ))}
            </div>
          ) : error ? (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>Error al cargar historial</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
              <AlertAction>
                <Button variant="outline" size="sm" onClick={() => setReloadTick((tick) => tick + 1)}>
                  Reintentar
                </Button>
              </AlertAction>
            </Alert>
          ) : operations.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <History />
                </EmptyMedia>
                <EmptyTitle>Sin movimientos registrados</EmptyTitle>
                <EmptyDescription>
                  Este producto todavía no tiene ingresos, traslados ni ventas.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : filteredOperations.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Search />
                </EmptyMedia>
                <EmptyTitle>Sin coincidencias</EmptyTitle>
                <EmptyDescription>
                  No hay movimientos que coincidan con los filtros aplicados.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFilters({ ...emptyMovementFilters })}
                >
                  <X data-icon="inline-start" />
                  Limpiar filtros
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <div className="flex flex-col gap-5">
              {dayGroups.map((group) => (
                <section key={group.day} className="flex flex-col gap-2">
                  <h3 className="sticky top-0 z-10 bg-popover/95 py-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase backdrop-blur">
                    {formatMovementDay(group.items[0].movementDate)}
                    <span className="ml-2 font-normal normal-case">({group.items.length})</span>
                  </h3>
                  <div className="divide-y rounded-md border bg-background">
                    {group.items.map((operation) => (
                      <OperationRow key={operation.key} operation={operation} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

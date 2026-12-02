import { useEffect, useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';

import { getMovementsByProduct } from '@/api/stockMovementApi';
import {
  formatMovementDay,
  formatMovementTime,
  formatQuantity,
  groupMovements,
  locationLabels,
  movementBadgeClass,
  movementTypeLabels,
} from '@/lib/stockMovements';
import { toast } from 'sonner';

import type { StockMovementOperation } from '@/lib/stockMovements';
import type { ProductResponse } from '@/types/product';
import type { StockMovementResponse } from '@/types/stockMovement';

interface StockMovementsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductResponse | null;
}

function OperationRow({ operation }: { operation: StockMovementOperation }) {
  if (operation.kind === 'transfer') {
    return (
      <div className="flex items-start gap-3 px-3 py-2.5">
        <span className="w-11 shrink-0 pt-0.5 text-xs tabular-nums text-muted-foreground">
          {formatMovementTime(operation.movementDate)}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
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
  const quantityClass = positive ? 'text-emerald-600' : negative ? 'text-destructive' : '';
  const locationDetail =
    location === 'OPEN_DRUM' ? 'Tambor abierto' : `en ${locationLabels[location]}`;

  return (
    <div className="flex items-start gap-3 px-3 py-2.5">
      <span className="w-11 shrink-0 pt-0.5 text-xs tabular-nums text-muted-foreground">
        {formatMovementTime(operation.movementDate)}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <Badge variant="outline" className={movementBadgeClass(movementType)}>
            {movementTypeLabels[movementType] ?? movementType}
          </Badge>
          <span className="font-medium">{locationDetail}</span>
          {saleId != null && <span className="text-xs text-muted-foreground">#{saleId}</span>}
        </div>
        <p className="text-xs break-words text-muted-foreground">{operation.reason ?? 'Sin motivo'}</p>
      </div>
      <span className={`shrink-0 text-sm font-medium tabular-nums ${quantityClass}`}>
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

  useEffect(() => {
    if (!open || !product) return;
    let active = true;
    setLoading(true);
    void getMovementsByProduct(product.id)
      .then((data) => {
        if (active) setMovements(data);
      })
      .catch((error) => {
        if (active) toast.error(error instanceof Error ? error.message : 'No se pudo cargar el historial.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, product]);

  const operations = useMemo(() => groupMovements(movements), [movements]);

  const dayGroups = useMemo(() => {
    const groups = new Map<string, StockMovementOperation[]>();
    for (const operation of operations) {
      const day = operation.movementDate.slice(0, 10);
      const group = groups.get(day);
      if (group) {
        group.push(operation);
      } else {
        groups.set(day, [operation]);
      }
    }
    return Array.from(groups, ([day, items]) => ({ day, items }));
  }, [operations]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-3xl">
        <SheetHeader>
          <SheetTitle>Historial de movimientos</SheetTitle>
          <SheetDescription>
            {product ? `${product.code ?? '-'} — ${product.name}` : 'Producto'}
            {!loading && ` · ${operations.length} operación(es)`}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-auto px-4 pb-4">
          {loading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Cargando...</p>
          ) : operations.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Sin movimientos registrados.
            </p>
          ) : (
            <div className="space-y-5">
              {dayGroups.map((group) => (
                <section key={group.day} className="space-y-2">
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

import type { MovementType, StockLocation, StockMovementResponse } from '@/types/stockMovement';

export const movementTypeLabels: Record<MovementType, string> = {
  PURCHASE_ENTRY: 'Compra',
  LOCAL_TRANSFER: 'Traslado',
  STOCK_TRANSFER: 'Traslado',
  DRUM_OPENING: 'Apertura de tambor',
  SALE_EXIT: 'Venta',
  MANUAL_ADJUSTMENT: 'Ajuste manual',
  SALE_CANCELLATION: 'Anulación',
};

export const locationLabels: Record<StockLocation, string> = {
  LOCAL: 'Mostrador',
  WAREHOUSE: 'Depósito',
  OPEN_DRUM: 'Tambor abierto',
};

export interface SingleMovementOperation {
  kind: 'single';
  key: string;
  movementDate: string;
  movementType: MovementType;
  location: StockLocation;
  quantity: number;
  reason: string | null;
  saleId: number | null;
}

export interface TransferOperation {
  kind: 'transfer';
  key: string;
  movementDate: string;
  fromLocation: StockLocation;
  toLocation: StockLocation;
  quantity: number;
  reason: string | null;
}

export type StockMovementOperation = SingleMovementOperation | TransferOperation;

export type MovementTypeFilter = 'ALL' | MovementType;
export type LocationFilter = 'ALL' | StockLocation;

export interface MovementFilters {
  type: MovementTypeFilter;
  location: LocationFilter;
  fromDate: string;
  toDate: string;
}

export const emptyMovementFilters: MovementFilters = {
  type: 'ALL',
  location: 'ALL',
  fromDate: '',
  toDate: '',
};

export function hasActiveFilters(filters: MovementFilters): boolean {
  return (
    filters.type !== 'ALL' ||
    filters.location !== 'ALL' ||
    filters.fromDate !== '' ||
    filters.toDate !== ''
  );
}

function matchesType(operation: StockMovementOperation, type: MovementTypeFilter): boolean {
  if (type === 'ALL') return true;
  if (operation.kind === 'transfer') return type === 'STOCK_TRANSFER';
  if (type === 'STOCK_TRANSFER') {
    return operation.movementType === 'STOCK_TRANSFER' || operation.movementType === 'LOCAL_TRANSFER';
  }
  return operation.movementType === type;
}

function matchesLocation(operation: StockMovementOperation, location: LocationFilter): boolean {
  if (location === 'ALL') return true;
  if (operation.kind === 'transfer') {
    return operation.fromLocation === location || operation.toLocation === location;
  }
  return operation.location === location;
}

export function filterOperations(
  operations: StockMovementOperation[],
  filters: MovementFilters
): StockMovementOperation[] {
  return operations.filter((operation) => {
    if (!matchesType(operation, filters.type)) return false;
    if (!matchesLocation(operation, filters.location)) return false;

    const day = operation.movementDate.slice(0, 10);
    if (filters.fromDate && day < filters.fromDate) return false;
    if (filters.toDate && day > filters.toDate) return false;
    return true;
  });
}

function transferKey(movement: StockMovementResponse): string {
  return `${movement.movementDate}|${movement.reason ?? ''}|${Math.abs(movement.quantity)}`;
}

/**
 * Un traslado genera dos movimientos (salida y entrada) con la misma fecha y motivo.
 * Se agrupan en una sola operación para mostrarlos como un único traslado.
 */
export function groupMovements(movements: StockMovementResponse[]): StockMovementOperation[] {
  const transfersByKey = new Map<string, StockMovementResponse[]>();
  for (const movement of movements) {
    if (movement.movementType !== 'STOCK_TRANSFER') continue;
    const key = transferKey(movement);
    const group = transfersByKey.get(key);
    if (group) {
      group.push(movement);
    } else {
      transfersByKey.set(key, [movement]);
    }
  }

  const consumed = new Set<number>();
  const operations: StockMovementOperation[] = [];

  for (const movement of movements) {
    if (consumed.has(movement.id)) continue;

    if (movement.movementType === 'STOCK_TRANSFER') {
      const candidates = transfersByKey.get(transferKey(movement)) ?? [];
      const counterpart = candidates.find(
        (candidate) =>
          candidate.id !== movement.id &&
          !consumed.has(candidate.id) &&
          candidate.quantity * movement.quantity < 0
      );
      if (counterpart) {
        consumed.add(movement.id);
        consumed.add(counterpart.id);
        const outbound = movement.quantity < 0 ? movement : counterpart;
        const inbound = movement.quantity < 0 ? counterpart : movement;
        operations.push({
          kind: 'transfer',
          key: `transfer-${outbound.id}-${inbound.id}`,
          movementDate: movement.movementDate,
          fromLocation: outbound.location,
          toLocation: inbound.location,
          quantity: Math.abs(movement.quantity),
          reason: movement.reason,
        });
        continue;
      }
    }

    consumed.add(movement.id);
    operations.push({
      kind: 'single',
      key: `movement-${movement.id}`,
      movementDate: movement.movementDate,
      movementType: movement.movementType,
      location: movement.location,
      quantity: movement.quantity,
      reason: movement.reason,
      saleId: movement.saleId,
    });
  }

  return operations;
}

export function formatMovementTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

export function formatMovementDay(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  const label = date.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatQuantity(value: number, location: StockLocation): string {
  const isDrum = location === 'OPEN_DRUM';
  const formatted = value.toLocaleString('es-AR', {
    minimumFractionDigits: isDrum ? 2 : 0,
    maximumFractionDigits: isDrum ? 2 : 0,
  });
  return isDrum ? `${formatted} L` : formatted;
}

export function movementBadgeClass(type: MovementType): string {
  switch (type) {
    case 'PURCHASE_ENTRY':
      return 'border-emerald-500/40 text-emerald-700 dark:text-emerald-400';
    case 'SALE_EXIT':
      return 'border-destructive/40 text-destructive';
    case 'MANUAL_ADJUSTMENT':
      return 'border-amber-500/40 text-amber-700 dark:text-amber-400';
    case 'STOCK_TRANSFER':
    case 'LOCAL_TRANSFER':
      return 'border-sky-500/40 text-sky-700 dark:text-sky-400';
    case 'DRUM_OPENING':
      return 'border-violet-500/40 text-violet-700 dark:text-violet-400';
    case 'SALE_CANCELLATION':
      return 'border-muted-foreground/40 text-muted-foreground';
    default:
      return '';
  }
}

import type { PaymentMethod, SaleUnit } from '@/types/common';
import type {
  DailyClosingItemResponse,
  DailyClosingOperationResponse,
} from '@/types/report';

const paymentLabels: Record<PaymentMethod, string> = {
  CASH: 'Efectivo',
  TRANSFER: 'Transferencia',
  DEBIT: 'Débito',
  CREDIT: 'Crédito',
  QR: 'QR',
};

export const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
});

const literFormatter = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const unitFormatter = new Intl.NumberFormat('es-AR', {
  maximumFractionDigits: 0,
});

export function formatCurrency(value: number | null | undefined): string {
  return currencyFormatter.format(value ?? 0);
}

export function formatQuantity(quantity: number, unit: SaleUnit): string {
  return unit === 'LITER'
    ? `${literFormatter.format(quantity)} L`
    : `${unitFormatter.format(quantity)} u.`;
}

export function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('es-AR');
}

export function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(value: string): string {
  return `${formatDate(value)} · ${formatTime(value)}`;
}

export function formatLongDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function compactProductName(name: string, unit: SaleUnit): string {
  if (unit === 'LITER') return name;
  const codeMatch = name.match(/\b[A-Z0-9]{2,5}[-/][A-Z0-9./-]{2,}\b/i);
  return codeMatch ? codeMatch[0].toUpperCase() : name;
}

function formatItem(item: DailyClosingItemResponse): string {
  const name = compactProductName(item.productName || item.description, item.unit);
  return `${name} (${formatQuantity(item.quantity, item.unit)})`;
}

export function describeOperationSale(operation: DailyClosingOperationResponse): string {
  const items = operation.items.map(formatItem).join(', ');
  const detail = items || operation.description;

  if (operation.operationType !== 'SERVICE') {
    return detail;
  }

  const vehicle = [
    operation.brandModel ?? 'Vehículo',
    operation.licensePlate ? `(${operation.licensePlate})` : null,
  ]
    .filter(Boolean)
    .join(' ');

  return `${vehicle}: ${detail}`;
}

export function describeOperationPayments(operation: DailyClosingOperationResponse): string {
  if (operation.payments.length === 0) return 'Sin pagos';

  const groupedPayments = new Map<string, { label: string; amount: number }>();
  for (const payment of operation.payments) {
    const baseLabel = paymentLabels[payment.paymentMethod] ?? payment.paymentMethod;
    const label =
      payment.paymentMethod === 'CREDIT' && payment.installments
        ? `${baseLabel} (${payment.installments} ${
            payment.installments === 1 ? 'cuota' : 'cuotas'
          })`
        : baseLabel;
    const key = `${payment.paymentMethod}-${payment.installments ?? ''}`;
    const grouped = groupedPayments.get(key);
    if (grouped) {
      grouped.amount += payment.amount;
    } else {
      groupedPayments.set(key, { label, amount: payment.amount });
    }
  }

  const groups = Array.from(groupedPayments.values());
  if (groups.length === 1) {
    return groups[0].label;
  }

  return groups
    .map((group) => `${group.label} ${formatCurrency(group.amount)}`)
    .join(' + ');
}

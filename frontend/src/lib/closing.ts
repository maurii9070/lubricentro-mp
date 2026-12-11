import {
  getOilPresentation,
  isFilterCategory,
  type OilPresentation,
} from '@/constants/categories';
import { currencyFormatter, formatCurrency } from '@/lib/currency';
import { paymentLabels } from '@/lib/labels';

import type { SaleUnit } from '@/types/common';
import type {
  DailyClosingItemResponse,
  DailyClosingOperationResponse,
} from '@/types/report';

export { currencyFormatter, formatCurrency };

export interface ClosingDisplayItem {
  displayName: string;
  oilPresentation: OilPresentation | null;
  quantityText: string;
}

export interface OperationSaleSummary {
  vehiclePrefix: string | null;
  items: ClosingDisplayItem[];
  fallbackDescription: string;
}

const oilPresentationLabels: Record<OilPresentation, string> = {
  DRUM: 'Tambor',
  PACKAGED: 'Envasado',
};

const literFormatter = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const unitFormatter = new Intl.NumberFormat('es-AR', {
  maximumFractionDigits: 0,
});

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

export function formatBrandAndName(
  name: string,
  brand: string | null | undefined
): string {
  const normalizedName = name.trim();
  const normalizedBrand = brand?.trim() ?? '';
  if (!normalizedBrand) return normalizedName;
  if (!normalizedName) return normalizedBrand;

  const escapedBrand = normalizedBrand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const brandPattern = new RegExp(`(?:^|\\W)${escapedBrand}(?:$|\\W)`, 'i');
  return brandPattern.test(normalizedName)
    ? normalizedName
    : `${normalizedBrand} ${normalizedName}`;
}

function compactFilterCode(
  name: string,
  unit: SaleUnit,
  categoryName: string | null | undefined
): string | null {
  if (unit === 'LITER') return null;
  if (categoryName != null && !isFilterCategory(categoryName)) return null;
  const codeMatch = name.match(/\b[A-Z0-9]{2,5}[-/][A-Z0-9./-]{2,}\b/i);
  return codeMatch ? codeMatch[0].toUpperCase() : null;
}

function toClosingDisplayItem(item: DailyClosingItemResponse): ClosingDisplayItem {
  const baseName = item.productName || item.description;
  const filterCode = compactFilterCode(baseName, item.unit, item.categoryName);
  const displayName =
    filterCode ?? formatBrandAndName(baseName, item.productBrand);

  return {
    displayName,
    oilPresentation: getOilPresentation(item.categoryName, item.unit),
    quantityText: formatQuantity(item.quantity, item.unit),
  };
}

export function buildOperationSaleSummary(
  operation: DailyClosingOperationResponse
): OperationSaleSummary {
  const vehiclePrefix =
    operation.operationType === 'SERVICE'
      ? [
          operation.brandModel ?? 'Vehículo',
          operation.licensePlate ? `(${operation.licensePlate})` : null,
        ]
          .filter(Boolean)
          .join(' ')
      : null;

  return {
    vehiclePrefix,
    items: operation.items.map(toClosingDisplayItem),
    fallbackDescription: operation.description,
  };
}

export function describeOperationSale(operation: DailyClosingOperationResponse): string {
  const summary = buildOperationSaleSummary(operation);
  const items = summary.items
    .map((item) => {
      const presentationTag = item.oilPresentation
        ? ` [${oilPresentationLabels[item.oilPresentation]}]`
        : '';
      return `${item.displayName}${presentationTag} (${item.quantityText})`;
    })
    .join(', ');
  const detail = items || summary.fallbackDescription;

  return summary.vehiclePrefix ? `${summary.vehiclePrefix}: ${detail}` : detail;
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

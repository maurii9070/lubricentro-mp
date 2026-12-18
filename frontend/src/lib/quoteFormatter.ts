import { isFilterCategory } from '@/constants/categories';
import type { PosCartItem } from '@/store/usePosStore';

export const SERVICE_CREDIT_SURCHARGE_RATE = 0.2;

const PREVENTIVE_CHECKS_BLOCK = [
  'El service incluye los CONTROLES PREVENTIVOS de luces, altas, bajas, posición, balizas, freno, marcha atrás.',
  'Control de fluidos, refrigerante, liquido hidráulico, liquido freno, aceite caja, limpia parabrisas.',
  'Control pastillas de frenos.',
  'Control de amortiguadores.',
  'Control de batería.',
].join('\n');

const integerFormatter = new Intl.NumberFormat('es-AR', {
  maximumFractionDigits: 0,
});

export function roundUpToThousand(value: number): number {
  if (value <= 0) return 0;
  return Math.ceil(value / 1000) * 1000;
}

export function formatServicePrice(value: number): string {
  return `$ ${integerFormatter.format(roundUpToThousand(value))}`;
}

const FILTER_PREFIX_LABELS: { pattern: RegExp; label: string }[] = [
  { pattern: /^(FAP|FA|JFA)\b/i, label: 'Filtro de Aire' },
  { pattern: /^(WO|JFO|W\d)\b/i, label: 'Filtro de Aceite' },
  { pattern: /^(FC[IE]?|JFC)\b/i, label: 'Filtro de Combustible' },
  { pattern: /^(AKX|JFCAB|CU|CF)\b/i, label: 'Filtro de Habitáculo' },
];

export function formatItemLine(
  item: PosCartItem,
  includeProductCodes: boolean
): string {
  const rawDescription = item.description.trim();
  const baseName = item.productName?.trim();
  const stripped =
    baseName ||
    rawDescription.replace(/^[^-–—]+[-–—]\s*/, '').trim() ||
    rawDescription;

  const filterLabel = isFilterCategory(item.categoryName)
    ? (item.categoryName as string)
    : FILTER_PREFIX_LABELS.find(({ pattern }) => pattern.test(stripped))?.label ?? null;

  let description: string;
  if (filterLabel) {
    description = includeProductCodes ? `${filterLabel} ${stripped}` : filterLabel;
  } else {
    description = includeProductCodes ? rawDescription : stripped;
  }

  if (item.isDrumOil || item.quantity <= 1) {
    return description;
  }

  return `${item.quantity}x ${description}`;
}

export interface FormatServiceQuoteParams {
  items: PosCartItem[];
  baseTotal: number;
  vehicleLabel?: string;
  includeProductCodes: boolean;
  includePreventiveChecks: boolean;
}

export function formatServiceQuote({
  items,
  baseTotal,
  vehicleLabel,
  includeProductCodes,
  includePreventiveChecks,
}: FormatServiceQuoteParams): string {
  const sections: string[] = [];

  const trimmedVehicle = vehicleLabel?.trim();
  if (trimmedVehicle) {
    sections.push(`Service ${trimmedVehicle}`);
  }

  const itemLines = items
    .map((item) => formatItemLine(item, includeProductCodes))
    .filter((line) => line.length > 0);

  if (itemLines.length > 0) {
    sections.push(itemLines.join('\n'));
  }

  const cashTotal = roundUpToThousand(baseTotal);
  const creditTotal = roundUpToThousand(
    baseTotal * (1 + SERVICE_CREDIT_SURCHARGE_RATE)
  );

  sections.push(
    [
      `${formatServicePrice(creditTotal)} tarjeta 3 cuotas sin interés.`,
      `${formatServicePrice(cashTotal)} promo efectivo/transferencia`,
    ].join('\n')
  );

  if (includePreventiveChecks) {
    sections.push(PREVENTIVE_CHECKS_BLOCK);
  }

  return sections.join('\n\n');
}

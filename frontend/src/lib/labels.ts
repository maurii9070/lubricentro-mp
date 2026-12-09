import type { OperationType, PaymentMethod, Shift } from '@/types/common';

export const paymentLabels: Record<PaymentMethod, string> = {
  CASH: 'Efectivo',
  TRANSFER: 'Transferencia',
  DEBIT: 'Débito',
  CREDIT: 'Crédito',
  QR: 'QR',
};

export const shiftLabels: Record<Shift | 'ALL', string> = {
  ALL: 'Todo el día',
  MORNING: 'Turno Mañana',
  AFTERNOON: 'Turno Tarde',
};

export const operationLabels: Record<OperationType, string> = {
  QUICK_SALE: 'Venta rápida',
  SERVICE: 'Service de vehículo',
};

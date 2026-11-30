import type { Shift, OperationType, PaymentMethod, PriceType } from '@/types/common';

export interface PaymentMethodTotalResponse {
  paymentMethod: PaymentMethod;
  total: number;
}

export interface DailyClosingOperationResponse {
  saleId: number;
  operationDate: string;
  shift: Shift;
  operationType: OperationType;
  description: string;
  licensePlate: string | null;
  mileage: number | null;
  totalCharged: number;
  payments: PaymentMethodTotalResponse[];
}

export interface DrumConsumptionResponse {
  productId: number;
  productName: string;
  consumedLiters: number;
}

export interface DrumPriceTypeConsumptionResponse {
  productId: number;
  productName: string;
  priceType: PriceType | null;
  liters: number;
  amount: number;
}

export interface DailyClosingReportResponse {
  date: string;
  shift: Shift | null;
  shiftLabel: string | null;
  completedSalesCount: number;
  completedServicesCount: number;
  totalAmount: number;
  paymentsByMethod: PaymentMethodTotalResponse[];
  operations: DailyClosingOperationResponse[];
  drumConsumption: DrumConsumptionResponse[];
  drumPriceTypeConsumption: DrumPriceTypeConsumptionResponse[];
}
import type { Shift, OperationType, PaymentMethod, PriceType, SaleUnit } from '@/types/common';

export interface PaymentMethodTotalResponse {
  paymentMethod: PaymentMethod;
  total: number;
}

export interface DailyClosingPaymentResponse {
  paymentMethod: PaymentMethod;
  amount: number;
  installments: number | null;
}

export interface DailyClosingItemResponse {
  productId: number | null;
  description: string;
  productName: string;
  productBrand: string | null;
  categoryName: string | null;
  quantity: number;
  unit: SaleUnit;
  unitPrice: number;
  subtotal: number;
  priceType: PriceType | null;
}

export interface DailyClosingOperationResponse {
  saleId: number;
  operationDate: string;
  shift: Shift;
  operationType: OperationType;
  description: string;
  licensePlate: string | null;
  brandModel: string | null;
  mileage: number | null;
  totalCharged: number;
  items: DailyClosingItemResponse[];
  payments: DailyClosingPaymentResponse[];
}

export interface DrumConsumptionResponse {
  productId: number;
  productName: string;
  productBrand: string | null;
  consumedLiters: number;
}

export interface DrumPriceTypeConsumptionResponse {
  productId: number;
  productName: string;
  productBrand: string | null;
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
  surchargeTotal: number;
  paymentsByMethod: PaymentMethodTotalResponse[];
  operations: DailyClosingOperationResponse[];
  drumConsumption: DrumConsumptionResponse[];
  drumPriceTypeConsumption: DrumPriceTypeConsumptionResponse[];
}

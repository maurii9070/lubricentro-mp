import { create } from 'zustand';

import type { Installments, OperationType, PaymentMethod, PriceType } from '@/types/common';
import type { VehicleResponse } from '@/types/vehicle';

export interface PosCartItem {
  key: string;
  productId: number | null;
  description: string;
  categoryName?: string | null;
  productName?: string | null;
  isDrumOil: boolean;
  drumRemainingLiters: number | null;
  quantity: number;
  unitPrice: number;
  isManual: boolean;
  priceType: PriceType | null;
  particularPrice: number | null;
  servicePrice: number | null;
  isPriceOverridden: boolean;
}

export interface PosPayment {
  paymentMethod: PaymentMethod;
  amount: number;
  installments: Installments | null;
}

interface PosState {
  operationType: OperationType;
  operationDate: string;
  items: PosCartItem[];
  selectedVehicle: VehicleResponse | null;
  mileage: number | null;
  technicalNotes: string;
  baseTotal: number;
  isTotalOverridden: boolean;
  applyCreditSurcharge: boolean;
  payments: PosPayment[];

  setOperationType: (value: OperationType) => void;
  setOperationDate: (value: string) => void;
  addItem: (item: Omit<PosCartItem, 'key'> & { key?: string }) => void;
  removeItem: (key: string) => void;
  updateItemQuantity: (key: string, quantity: number) => void;
  updateItemUnitPrice: (key: string, unitPrice: number) => void;
  setSelectedVehicle: (vehicle: VehicleResponse | null) => void;
  clearVehicle: () => void;
  setMileage: (value: number | null) => void;
  setTechnicalNotes: (value: string) => void;
  setBaseTotal: (value: number) => void;
  resetBaseTotal: () => void;
  setApplyCreditSurcharge: (value: boolean) => void;
  addPayment: () => void;
  removePayment: (index: number) => void;
  updatePayment: (index: number, patch: Partial<PosPayment>) => void;
  completeBalance: (index: number) => void;
  resetPos: () => void;
}

const CREDIT_SURCHARGE_RATE = 0.2;

function nowLocalDateTime(): string {
  const date = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function calculateSubtotal(items: PosCartItem[]): number {
  return items.reduce(
    (accumulator, item) => accumulator + item.quantity * item.unitPrice,
    0
  );
}

export function normalizeMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function hasCreditPayment(payments: PosPayment[]): boolean {
  return payments.some((payment) => payment.paymentMethod === 'CREDIT');
}

export function calculateCreditSurcharge(
  baseTotal: number,
  payments: PosPayment[],
  applyCreditSurcharge = true
): number {
  if (!applyCreditSurcharge || !hasCreditPayment(payments)) return 0;
  return normalizeMoney(baseTotal * CREDIT_SURCHARGE_RATE);
}

export function calculateChargedTotal(
  baseTotal: number,
  payments: PosPayment[],
  applyCreditSurcharge = true
): number {
  return normalizeMoney(
    baseTotal + calculateCreditSurcharge(baseTotal, payments, applyCreditSurcharge)
  );
}

function calculateChargedTotalForState(
  baseTotal: number,
  payments: PosPayment[],
  applyCreditSurcharge: boolean
): number {
  return calculateChargedTotal(baseTotal, payments, applyCreditSurcharge);
}

function syncSinglePayment(
  payments: PosPayment[],
  baseTotal: number,
  applyCreditSurcharge: boolean
): PosPayment[] {
  if (payments.length !== 1) return payments;
  const chargedTotal = calculateChargedTotalForState(
    baseTotal,
    payments,
    applyCreditSurcharge
  );
  return [{ ...payments[0], amount: chargedTotal }];
}

export const usePosStore = create<PosState>((set, get) => ({
  operationType: 'QUICK_SALE',
  operationDate: nowLocalDateTime(),
  items: [],
  selectedVehicle: null,
  mileage: null,
  technicalNotes: '',
  baseTotal: 0,
  isTotalOverridden: false,
  applyCreditSurcharge: true,
  payments: [{ paymentMethod: 'CASH', amount: 0, installments: null }],

  setOperationType: (value) =>
    set((state) => {
      const items = state.items.map((item) => {
        if (!item.isDrumOil || item.isManual) {
          return item;
        }
        const priceType: PriceType =
          value === 'SERVICE' && item.servicePrice != null ? 'SERVICE' : 'PARTICULAR';
        const defaultPrice =
          priceType === 'SERVICE' ? item.servicePrice : item.particularPrice;
        const unitPrice = item.isPriceOverridden
          ? item.unitPrice
          : (defaultPrice ?? item.unitPrice);
        return { ...item, priceType, unitPrice };
      });
      const subtotal = normalizeMoney(calculateSubtotal(items));
      const baseTotal = state.isTotalOverridden ? state.baseTotal : subtotal;
      return {
        operationType: value,
        items,
        baseTotal,
        payments: syncSinglePayment(state.payments, baseTotal, state.applyCreditSurcharge),
      };
    }),

  setOperationDate: (value) => set({ operationDate: value }),

  addItem: (item) => {
    set((state) => {
      const existingIndex =
        item.productId != null
          ? state.items.findIndex((existing) => existing.productId === item.productId)
          : -1;
      let items: PosCartItem[];
      if (existingIndex >= 0) {
        items = state.items.map((existing, index) =>
          index === existingIndex
            ? {
                ...existing,
                quantity: Math.round((existing.quantity + item.quantity) * 100) / 100,
              }
            : existing
        );
      } else {
        const key = item.key ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const newItem: PosCartItem = { ...item, key };
        items = [...state.items, newItem];
      }
      const subtotal = normalizeMoney(calculateSubtotal(items));
      const baseTotal = state.isTotalOverridden ? state.baseTotal : subtotal;
      return {
        items,
        baseTotal,
        payments: syncSinglePayment(state.payments, baseTotal, state.applyCreditSurcharge),
      };
    });
  },

  removeItem: (key) => {
    set((state) => {
      const items = state.items.filter((item) => item.key !== key);
      const subtotal = normalizeMoney(calculateSubtotal(items));
      const baseTotal = state.isTotalOverridden ? state.baseTotal : subtotal;
      return {
        items,
        baseTotal,
        payments: syncSinglePayment(state.payments, baseTotal, state.applyCreditSurcharge),
      };
    });
  },

  updateItemQuantity: (key, quantity) => {
    set((state) => {
      const items = state.items.map((item) =>
        item.key === key ? { ...item, quantity } : item
      );
      const subtotal = normalizeMoney(calculateSubtotal(items));
      const baseTotal = state.isTotalOverridden ? state.baseTotal : subtotal;
      return {
        items,
        baseTotal,
        payments: syncSinglePayment(state.payments, baseTotal, state.applyCreditSurcharge),
      };
    });
  },

  updateItemUnitPrice: (key, unitPrice) => {
    set((state) => {
      const items = state.items.map((item) =>
        item.key === key ? { ...item, unitPrice, isPriceOverridden: true } : item
      );
      const subtotal = normalizeMoney(calculateSubtotal(items));
      const baseTotal = state.isTotalOverridden ? state.baseTotal : subtotal;
      return {
        items,
        baseTotal,
        payments: syncSinglePayment(state.payments, baseTotal, state.applyCreditSurcharge),
      };
    });
  },

  setSelectedVehicle: (vehicle) => set({ selectedVehicle: vehicle }),

  clearVehicle: () =>
    set({ selectedVehicle: null, mileage: null, technicalNotes: '' }),

  setMileage: (value) => set({ mileage: value }),

  setTechnicalNotes: (value) => set({ technicalNotes: value }),

  setBaseTotal: (value) =>
    set((state) => ({
      baseTotal: value,
      isTotalOverridden: true,
      payments: syncSinglePayment(state.payments, value, state.applyCreditSurcharge),
    })),

  resetBaseTotal: () => {
    const state = get();
    const subtotal = normalizeMoney(calculateSubtotal(state.items));
    set({
      baseTotal: subtotal,
      isTotalOverridden: false,
      payments: syncSinglePayment(state.payments, subtotal, state.applyCreditSurcharge),
    });
  },

  setApplyCreditSurcharge: (value) =>
    set((state) => ({
      applyCreditSurcharge: value,
      payments: syncSinglePayment(state.payments, state.baseTotal, value),
    })),

  addPayment: () =>
    set((state) => {
      const chargedTotal = calculateChargedTotal(
        state.baseTotal,
        state.payments,
        state.applyCreditSurcharge
      );
      const paymentsTotal = state.payments.reduce(
        (accumulator, payment) => accumulator + payment.amount,
        0
      );
      const remaining = Math.max(normalizeMoney(chargedTotal - paymentsTotal), 0);
      return {
        payments: [
          ...state.payments,
          { paymentMethod: 'CASH', amount: remaining, installments: null },
        ],
      };
    }),

  removePayment: (index) =>
    set((state) => ({
      payments: state.payments.filter((_, currentIndex) => currentIndex !== index),
    })),

  updatePayment: (index, patch) =>
    set((state) => {
      const payments = state.payments.map((payment, currentIndex) => {
        if (currentIndex !== index) {
          return payment;
        }
        const next = { ...payment, ...patch };
        if (patch.paymentMethod !== undefined) {
          next.installments = patch.paymentMethod === 'CREDIT' ? (patch.installments ?? 1) : null;
        }
        return next;
      });

      if (payments.length === 1 && patch.amount === undefined) {
        return {
          payments: syncSinglePayment(
            payments,
            state.baseTotal,
            state.applyCreditSurcharge
          ),
        };
      }

      if (patch.paymentMethod === 'CREDIT') {
        const otherTotal = payments.reduce(
          (accumulator, payment, currentIndex) =>
            currentIndex === index ? accumulator : accumulator + payment.amount,
          0
        );
        const chargedTotal = calculateChargedTotal(
          state.baseTotal,
          payments,
          state.applyCreditSurcharge
        );
        payments[index] = {
          ...payments[index],
          amount: Math.max(normalizeMoney(chargedTotal - otherTotal), 0),
        };
      }

      return { payments };
    }),

  completeBalance: (index) => {
    set((state) => {
      const otherTotal = state.payments.reduce(
        (accumulator, payment, currentIndex) =>
          currentIndex === index ? accumulator : accumulator + payment.amount,
        0
      );
      const chargedTotal = calculateChargedTotal(
        state.baseTotal,
        state.payments,
        state.applyCreditSurcharge
      );
      const remaining = normalizeMoney(chargedTotal - otherTotal);
      const payments = state.payments.map((payment, currentIndex) =>
        currentIndex === index ? { ...payment, amount: Math.max(remaining, 0) } : payment
      );
      return { payments };
    });
  },

  resetPos: () =>
    set({
      operationType: 'QUICK_SALE',
      operationDate: nowLocalDateTime(),
      items: [],
      selectedVehicle: null,
      mileage: null,
      technicalNotes: '',
      baseTotal: 0,
      isTotalOverridden: false,
      applyCreditSurcharge: true,
      payments: [{ paymentMethod: 'CASH', amount: 0, installments: null }],
    }),
}));

import { useMemo } from 'react';

import { Button } from '@/components/ui/button';
import { CurrencyInput } from '@/components/ui/currency-input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import type { Installments, PaymentMethod } from '@/types/common';
import type { PosPayment } from '@/store/usePosStore';

interface PaymentSummaryCardProps {
  subtotal: number;
  baseTotal: number;
  surchargeAmount: number;
  chargedTotal: number;
  isTotalOverridden: boolean;
  hasCreditPayment: boolean;
  applyCreditSurcharge: boolean;
  onApplyCreditSurchargeChange: (value: boolean) => void;
  onBaseTotalChange: (value: number) => void;
  onResetTotal: () => void;
  payments: PosPayment[];
  onAddPayment: () => void;
  onRemovePayment: (index: number) => void;
  onUpdatePayment: (index: number, patch: Partial<PosPayment>) => void;
  onCompleteBalance: (index: number) => void;
  itemsCount: number;
  hasInvalidQuantity?: boolean;
  isService: boolean;
  hasVehicle: boolean;
  onConfirm: () => void;
  confirming: boolean;
}

const PAYMENT_METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: 'CASH', label: 'Efectivo' },
  { value: 'TRANSFER', label: 'Transferencia' },
  { value: 'DEBIT', label: 'Débito' },
  { value: 'CREDIT', label: 'Crédito' },
  { value: 'QR', label: 'QR' },
];

const INSTALLMENT_OPTIONS: { value: string; label: string }[] = [
  { value: '1', label: '1 cuota' },
  { value: '3', label: '3 cuotas' },
];

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
});

export function PaymentSummaryCard({
  subtotal,
  baseTotal,
  surchargeAmount,
  chargedTotal,
  isTotalOverridden,
  hasCreditPayment,
  applyCreditSurcharge,
  onApplyCreditSurchargeChange,
  onBaseTotalChange,
  onResetTotal,
  payments,
  onAddPayment,
  onRemovePayment,
  onUpdatePayment,
  onCompleteBalance,
  itemsCount,
  hasInvalidQuantity = false,
  isService,
  hasVehicle,
  onConfirm,
  confirming,
}: PaymentSummaryCardProps) {
  const paymentsTotal = useMemo(
    () => payments.reduce((accumulator, payment) => accumulator + payment.amount, 0),
    [payments]
  );

  const difference = chargedTotal - paymentsTotal;
  const isBalanced = Math.abs(difference) < 0.005;

  const canConfirm =
    itemsCount > 0 &&
    !hasInvalidQuantity &&
    payments.length > 0 &&
    isBalanced &&
    (!isService || hasVehicle) &&
    !confirming;

  const disabledReason =
    itemsCount === 0
      ? 'Agregá al menos un ítem para continuar.'
      : hasInvalidQuantity
        ? 'Revisá las cantidades: deben ser mayores a 0.'
        : isService && !hasVehicle
          ? 'Seleccioná un vehículo para el service.'
          : !isBalanced
            ? 'Completá el monto de los pagos para que coincida con el total.'
            : null;

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <h3 className="text-sm font-semibold">Totales y pagos</h3>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Subtotal calculado</span>
          <span className="font-medium tabular-nums">
            {currencyFormatter.format(subtotal)}
          </span>
        </div>

        <div className="space-y-1">
          <Label htmlFor="base-total-input">Total base (ARS)</Label>
          <div className="flex gap-2">
            <CurrencyInput
              id="base-total-input"
              value={baseTotal}
              onChange={onBaseTotalChange}
              ariaLabel="Total base en pesos"
              className="font-semibold"
            />
            {isTotalOverridden && (
              <Button type="button" variant="outline" size="sm" onClick={onResetTotal}>
                Reset
              </Button>
            )}
          </div>
          {isTotalOverridden && (
            <p className="text-xs text-muted-foreground">
              Total editado manualmente (promo/redondeo).
            </p>
          )}
        </div>

        {hasCreditPayment && (
          <div className="space-y-1">
            <div
              className={`flex items-center justify-between text-sm ${
                applyCreditSurcharge
                  ? 'text-amber-700 dark:text-amber-300'
                  : 'text-muted-foreground'
              }`}
            >
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={applyCreditSurcharge}
                  onChange={(event) => onApplyCreditSurchargeChange(event.target.checked)}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <span>Recargo tarjeta crédito (20%)</span>
              </label>
              <span className="font-medium tabular-nums">
                {currencyFormatter.format(surchargeAmount)}
              </span>
            </div>
            {!applyCreditSurcharge && (
              <p className="text-xs text-muted-foreground">
                Sin recargo aplicado (precio final acordado).
              </p>
            )}
          </div>
        )}

        <div className="flex items-center justify-between border-t pt-2 text-sm font-semibold">
          <span>Total a cobrar</span>
          <span className="tabular-nums">{currencyFormatter.format(chargedTotal)}</span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Medios de pago</span>
          <Button type="button" variant="outline" size="sm" onClick={onAddPayment}>
            + Agregar medio de pago
          </Button>
        </div>

        {payments.map((payment, index) => {
          const remainingForPayment = Math.max(
            chargedTotal - (paymentsTotal - payment.amount),
            0
          );
          return (
            <div key={index} className="space-y-2 rounded-md border p-2">
              <div className="flex items-center gap-2">
                <Select
                  value={payment.paymentMethod}
                  onValueChange={(value) =>
                    onUpdatePayment(index, { paymentMethod: value as PaymentMethod })
                  }
                  items={PAYMENT_METHOD_OPTIONS}
                >
                  <SelectTrigger size="sm" className="flex-1 min-w-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHOD_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {payments.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onRemovePayment(index)}
                    aria-label="Quitar pago"
                  >
                    ✕
                  </Button>
                )}
              </div>

              {payment.paymentMethod === 'CREDIT' && (
                <div className="flex items-center gap-2">
                  <Label className="text-xs text-muted-foreground">Cuotas</Label>
                  <Select
                    value={String(payment.installments ?? 1)}
                    onValueChange={(value) =>
                      onUpdatePayment(index, {
                        installments: Number(value) as Installments,
                      })
                    }
                    items={INSTALLMENT_OPTIONS}
                  >
                    <SelectTrigger size="sm" className="h-7 w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {INSTALLMENT_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="flex items-center gap-2">
                <CurrencyInput
                  value={payment.amount}
                  onChange={(value) => onUpdatePayment(index, { amount: value })}
                  ariaLabel={`Monto del pago ${index + 1}`}
                  className="h-7 min-w-0 flex-1"
                />

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onCompleteBalance(index)}
                  title={`Completar ${currencyFormatter.format(remainingForPayment)}`}
                >
                  Completar
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <div
        className={`rounded-md p-3 text-sm font-medium ${
          isBalanced
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
            : 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300'
        }`}
      >
        {isBalanced
          ? `Pagos completos (${currencyFormatter.format(paymentsTotal)})`
          : difference > 0
            ? `Faltan ${currencyFormatter.format(difference)}`
            : `Sobran ${currencyFormatter.format(Math.abs(difference))}`}
      </div>

      <Button
        type="button"
        className="w-full"
        disabled={!canConfirm}
        onClick={onConfirm}
      >
        {confirming ? 'Registrando...' : 'Revisar operación'}
      </Button>
      {!confirming && disabledReason && (
        <p className="text-center text-xs text-muted-foreground">{disabledReason}</p>
      )}
    </div>
  );
}

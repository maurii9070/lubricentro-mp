import { useMemo } from 'react';
import { Plus, X } from 'lucide-react';

import { cn } from '@/lib/utils';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { CurrencyInput } from '@/components/ui/currency-input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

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

import { currencyFormatter } from '@/lib/currency';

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
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Totales y pagos</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Subtotal calculado</span>
          <span className="font-medium tabular-nums">
            {currencyFormatter.format(subtotal)}
          </span>
        </div>

        <div className="flex flex-col gap-1">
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
          <div className="flex flex-col gap-1">
            <div
              className={cn(
                'flex items-center justify-between text-sm',
                applyCreditSurcharge ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              <div className="flex items-center gap-2">
                <Checkbox
                  id="credit-surcharge-checkbox"
                  checked={applyCreditSurcharge}
                  onCheckedChange={(checked) => onApplyCreditSurchargeChange(checked === true)}
                />
                <Label htmlFor="credit-surcharge-checkbox" className="cursor-pointer font-normal">
                  Recargo tarjeta crédito (20%)
                </Label>
              </div>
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

        <Separator />
        <div className="flex items-center justify-between text-sm font-semibold">
          <span>Total a cobrar</span>
          <span className="tabular-nums">{currencyFormatter.format(chargedTotal)}</span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Medios de pago</span>
          <Button type="button" variant="outline" size="sm" onClick={onAddPayment}>
            <Plus data-icon="inline-start" />
            Agregar medio de pago
          </Button>
        </div>

        {payments.map((payment, index) => {
          const remainingForPayment = Math.max(
            chargedTotal - (paymentsTotal - payment.amount),
            0
          );
          return (
            <div key={index} className="flex flex-col gap-2 rounded-md border p-2">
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
                    <SelectGroup>
                      {PAYMENT_METHOD_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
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
                    <X />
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
                      <SelectGroup>
                        {INSTALLMENT_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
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

      <Alert variant={isBalanced ? 'default' : 'destructive'}>
        <AlertDescription>
          {isBalanced
            ? `Pagos completos (${currencyFormatter.format(paymentsTotal)})`
            : difference > 0
              ? `Faltan ${currencyFormatter.format(difference)}`
              : `Sobran ${currencyFormatter.format(Math.abs(difference))}`}
        </AlertDescription>
      </Alert>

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
      </CardContent>
    </Card>
  );
}

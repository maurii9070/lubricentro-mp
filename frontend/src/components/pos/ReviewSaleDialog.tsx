import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { formatDateTime } from '@/lib/closing';

import type { OperationType, Shift } from '@/types/common';
import type { PosCartItem, PosPayment } from '@/store/usePosStore';
import type { VehicleResponse } from '@/types/vehicle';

interface ReviewSaleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  operationType: OperationType;
  shift: Shift;
  operationDate: string;
  items: PosCartItem[];
  subtotal: number;
  baseTotal: number;
  surchargeAmount: number;
  chargedTotal: number;
  payments: PosPayment[];
  selectedVehicle: VehicleResponse | null;
  mileage: number | null;
  technicalNotes: string;
  onConfirm: () => void;
  confirming: boolean;
}

import { currencyFormatter } from '@/lib/currency';
import { operationLabels, paymentLabels, shiftLabels } from '@/lib/labels';

function describePayment(payment: PosPayment): string {
  const label = paymentLabels[payment.paymentMethod];
  if (payment.paymentMethod === 'CREDIT' && payment.installments) {
    return `${label} · ${payment.installments} ${
      payment.installments === 1 ? 'cuota' : 'cuotas'
    }`;
  }
  return label;
}

export function ReviewSaleDialog({
  open,
  onOpenChange,
  operationType,
  shift,
  operationDate,
  items,
  subtotal,
  baseTotal,
  surchargeAmount,
  chargedTotal,
  payments,
  selectedVehicle,
  mileage,
  technicalNotes,
  onConfirm,
  confirming,
}: ReviewSaleDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Revisar operación antes de confirmar</DialogTitle>
          <DialogDescription>
            Verificá los datos. Si todo es correcto, confirmá para registrar la operación.
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-w-0 flex-col gap-4 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <span className="text-muted-foreground">Tipo</span>
            <span className="font-medium">{operationLabels[operationType]}</span>
            <span className="text-muted-foreground">Turno</span>
            <span className="font-medium">{shiftLabels[shift]}</span>
            <span className="text-muted-foreground">Fecha y hora</span>
            <span className="font-medium">
              {operationDate ? formatDateTime(operationDate) : 'Ahora'}
            </span>
          </div>

          {operationType === 'SERVICE' && selectedVehicle && (
            <div className="rounded-md bg-muted/50 p-3">
              <p className="font-medium">{selectedVehicle.licensePlate}</p>
              <p className="text-muted-foreground">{selectedVehicle.brandModel}</p>
              {mileage != null && <p className="text-muted-foreground">Km: {mileage}</p>}
              {technicalNotes && (
                <p className="break-words text-muted-foreground">{technicalNotes}</p>
              )}
            </div>
          )}

          <div className="max-h-80 overflow-y-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ítem</TableHead>
                  <TableHead className="text-right">Cant.</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">P. Unit.</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.key}>
                    <TableCell className="whitespace-normal break-words align-top">
                      <div className="flex flex-col gap-0.5">
                        <span className="leading-snug">{item.description}</span>
                        <span className="text-xs text-muted-foreground sm:hidden">
                          P. unit.: {currencyFormatter.format(item.unitPrice)}
                        </span>
                        {item.isDrumOil && item.priceType && (
                          <span className="text-xs text-muted-foreground">
                            Tarifa: {item.priceType === 'SERVICE' ? 'Service' : 'Particular'}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="align-top text-right tabular-nums">
                      {item.quantity}
                    </TableCell>
                    <TableCell className="hidden align-top text-right tabular-nums sm:table-cell">
                      {currencyFormatter.format(item.unitPrice)}
                    </TableCell>
                    <TableCell className="align-top text-right tabular-nums">
                      {currencyFormatter.format(item.quantity * item.unitPrice)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col gap-1 border-t pt-2">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Subtotal calculado</span>
              <span className="tabular-nums">{currencyFormatter.format(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Total base</span>
              <span className="tabular-nums">{currencyFormatter.format(baseTotal)}</span>
            </div>
            {surchargeAmount > 0 && (
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Recargo tarjeta crédito (20%)</span>
                <span className="tabular-nums">{currencyFormatter.format(surchargeAmount)}</span>
              </div>
            )}
            <div className="flex items-center justify-between font-semibold">
              <span>Total a cobrar</span>
              <span className="tabular-nums">{currencyFormatter.format(chargedTotal)}</span>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">Pagos</span>
            {payments.map((payment, index) => (
              <div key={index} className="flex items-center justify-between text-xs">
                <span>{describePayment(payment)}</span>
                <span className="tabular-nums">{currencyFormatter.format(payment.amount)}</span>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={confirming}>
            Volver a editar
          </Button>
          <Button onClick={onConfirm} disabled={confirming}>
            {confirming ? 'Registrando...' : 'Confirmar y registrar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
import { Copy } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDateTime } from '@/lib/closing';

import type { SalePaymentResponse, SaleResponse } from '@/types/sale';

interface ReceiptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sale: SaleResponse | null;
}

import { currencyFormatter } from '@/lib/currency';
import { operationLabels, paymentLabels, shiftLabels } from '@/lib/labels';

function describePayment(payment: SalePaymentResponse): string {
  const label = paymentLabels[payment.paymentMethod] ?? payment.paymentMethod;
  if (payment.paymentMethod === 'CREDIT' && payment.installments) {
    return `${label} · ${payment.installments} ${
      payment.installments === 1 ? 'cuota' : 'cuotas'
    }`;
  }
  return label;
}

export function ReceiptDialog({ open, onOpenChange, sale }: ReceiptDialogProps) {
  if (!sale) {
    return null;
  }

  async function handleCopyReceipt() {
    if (!sale) return;
    const lines = [
      `Comprobante #${sale.id} — ${operationLabels[sale.operationType] ?? sale.operationType}`,
      `Fecha: ${formatDateTime(sale.operationDate)} · ${shiftLabels[sale.shift] ?? sale.shift}`,
      ...(sale.vehicleService
        ? [
            `Vehículo: ${sale.vehicleService.licensePlate} (${sale.vehicleService.brandModel})`,
            ...(sale.vehicleService.mileage != null ? [`Km: ${sale.vehicleService.mileage}`] : []),
          ]
        : []),
      '--- Ítems ---',
      ...sale.items.map(
        (item) =>
          `${item.quantity}x ${item.description} (${currencyFormatter.format(item.subtotal)})`
      ),
      `Total cobrado: ${currencyFormatter.format(sale.totalCharged)}`,
      `Pagos: ${sale.payments
        .map((p) => `${describePayment(p)}: ${currencyFormatter.format(p.amount)}`)
        .join(' | ')}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast.success('Comprobante copiado al portapapeles.');
    } catch {
      toast.error('No se pudo copiar el comprobante.');
    }
  }

  async function handleCopyServiceCard() {
    if (!sale?.vehicleService) return;
    const itemsText = sale.items.map((item) => `${item.quantity}x ${item.description}`).join(', ');
    const lines = [
      `Ficha de Service — ${sale.vehicleService.licensePlate} (${sale.vehicleService.brandModel})`,
      `Fecha: ${formatDateTime(sale.operationDate)}`,
      ...(sale.vehicleService.mileage != null ? [`Kilometraje: ${sale.vehicleService.mileage} km`] : []),
      `Ítems / Repuestos: ${itemsText}`,
      ...(sale.vehicleService.technicalNotes
        ? [`Observaciones: ${sale.vehicleService.technicalNotes}`]
        : []),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast.success('Ficha de service copiada al portapapeles.');
    } catch {
      toast.error('No se pudo copiar la ficha de service.');
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Operación registrada</DialogTitle>
          <DialogDescription>
            La venta #{sale.id} se registró correctamente.
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-w-0 flex-col gap-3 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <span className="text-muted-foreground">Tipo</span>
            <span className="font-medium">{operationLabels[sale.operationType] ?? sale.operationType}</span>
            <span className="text-muted-foreground">Turno</span>
            <span className="font-medium">{shiftLabels[sale.shift] ?? sale.shift}</span>
            <span className="text-muted-foreground">Fecha y hora</span>
            <span className="font-medium">{formatDateTime(sale.operationDate)}</span>
            <span className="text-muted-foreground">Estado</span>
            <span className="font-medium">{sale.status === 'COMPLETED' ? 'Completada' : 'Anulada'}</span>
          </div>

          {sale.vehicleService && (
            <div className="rounded-md bg-muted/50 p-2">
              <p className="font-medium">{sale.vehicleService.licensePlate}</p>
              <p className="text-muted-foreground">{sale.vehicleService.brandModel}</p>
              {sale.vehicleService.mileage != null && (
                <p className="text-muted-foreground">Km: {sale.vehicleService.mileage}</p>
              )}
              {sale.vehicleService.technicalNotes && (
                <p className="break-words text-muted-foreground">
                  {sale.vehicleService.technicalNotes}
                </p>
              )}
            </div>
          )}

          <div className="max-h-80 overflow-y-auto rounded-md border print:max-h-none print:overflow-visible">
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
                {sale.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="whitespace-normal break-words align-top">
                      <div className="flex flex-col gap-0.5">
                        <span className="leading-snug">{item.description}</span>
                        <span className="text-xs text-muted-foreground sm:hidden">
                          P. unit.: {currencyFormatter.format(item.unitPrice)}
                        </span>
                        {item.priceType === 'SERVICE' && (
                          <span className="text-xs text-muted-foreground">Tarifa service</span>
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
                      {currencyFormatter.format(item.subtotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col gap-1 border-t pt-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Total base</span>
              <span className="tabular-nums">{currencyFormatter.format(sale.baseTotal)}</span>
            </div>
            {sale.surchargeAmount > 0 && (
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>Recargo tarjeta crédito (20%)</span>
                <span className="tabular-nums">
                  {currencyFormatter.format(sale.surchargeAmount)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between border-t pt-2 font-semibold">
              <span>Total cobrado</span>
              <span className="tabular-nums">{currencyFormatter.format(sale.totalCharged)}</span>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">Pagos</span>
            {sale.payments.map((payment) => (
              <div key={payment.id} className="flex items-center justify-between text-xs">
                <span>{describePayment(payment)}</span>
                <span className="tabular-nums">{currencyFormatter.format(payment.amount)}</span>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter className="flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={handleCopyReceipt}>
            <Copy data-icon="inline-start" />
            Copiar comprobante
          </Button>
          {sale.vehicleService && (
            <Button type="button" variant="outline" onClick={handleCopyServiceCard}>
              <Copy data-icon="inline-start" />
              Copiar ficha de service
            </Button>
          )}
          <Button onClick={() => onOpenChange(false)}>Cerrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
import { useState } from 'react';
import { Eye, XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  describeOperationPayments,
  describeOperationSale,
  formatCurrency,
  formatDateTime,
} from '@/lib/closing';

import type { DailyClosingOperationResponse } from '@/types/report';

interface ClosingSalesTableProps {
  operations: DailyClosingOperationResponse[];
  onCancel: (operation: DailyClosingOperationResponse) => void;
}

export function ClosingSalesTable({ operations, onCancel }: ClosingSalesTableProps) {
  const [selectedOperation, setSelectedOperation] =
    useState<DailyClosingOperationResponse | null>(null);

  const total = operations.reduce(
    (accumulator, operation) => accumulator + operation.totalCharged,
    0
  );

  return (
    <div className="rounded-md border print:shadow-none">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-32">Fecha</TableHead>
            <TableHead className="min-w-48">Venta</TableHead>
            <TableHead className="min-w-28 text-right">Importe</TableHead>
            <TableHead className="min-w-36">Tipo de pago</TableHead>
            <TableHead className="w-20 print:hidden" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {operations.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="py-6 text-center text-sm text-muted-foreground">
                Sin operaciones en este turno.
              </TableCell>
            </TableRow>
          ) : (
            operations.map((operation) => (
              <TableRow key={operation.saleId} className="print:break-inside-avoid">
                <TableCell className="whitespace-nowrap align-top text-xs text-muted-foreground">
                  {formatDateTime(operation.operationDate)}
                </TableCell>
                <TableCell className="max-w-md whitespace-normal break-words align-top text-sm">
                  {describeOperationSale(operation)}
                </TableCell>
                <TableCell className="whitespace-nowrap text-right align-top text-sm font-medium tabular-nums">
                  {formatCurrency(operation.totalCharged)}
                </TableCell>
                <TableCell className="whitespace-normal break-words align-top text-xs text-muted-foreground">
                  {describeOperationPayments(operation)}
                </TableCell>
                <TableCell className="align-top print:hidden">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title={`Ver detalle de operación #${operation.saleId}`}
                      aria-label={`Ver detalle de operación #${operation.saleId}`}
                      onClick={() => setSelectedOperation(operation)}
                    >
                      <Eye />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive"
                      title={`Anular operación #${operation.saleId}`}
                      aria-label={`Anular operación #${operation.saleId}`}
                      onClick={() => onCancel(operation)}
                    >
                      <XCircle />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2} className="text-xs font-semibold">
              Total del turno
            </TableCell>
            <TableCell className="text-right text-xs font-semibold tabular-nums">
              {formatCurrency(total)}
            </TableCell>
            <TableCell />
            <TableCell className="print:hidden" />
          </TableRow>
        </TableFooter>
      </Table>

      <Dialog
        open={selectedOperation !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedOperation(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Detalle de operación #{selectedOperation?.saleId}
            </DialogTitle>
            <DialogDescription>
              {selectedOperation
                ? formatDateTime(selectedOperation.operationDate)
                : ''}
            </DialogDescription>
          </DialogHeader>
          {selectedOperation && (
            <div className="flex flex-col gap-3 text-sm">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium uppercase text-muted-foreground">
                  Venta
                </span>
                <p className="whitespace-pre-wrap break-words">
                  {describeOperationSale(selectedOperation)}
                </p>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium uppercase text-muted-foreground">
                  Tipo de pago
                </span>
                <p className="text-muted-foreground">
                  {describeOperationPayments(selectedOperation)}
                </p>
              </div>
              <div className="flex items-center justify-between border-t pt-3 font-semibold">
                <span>Total cobrado</span>
                <span className="tabular-nums">
                  {formatCurrency(selectedOperation.totalCharged)}
                </span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

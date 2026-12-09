import { XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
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
            <TableHead className="w-10 print:hidden" />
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
    </div>
  );
}

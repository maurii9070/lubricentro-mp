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
            <TableHead className="w-36">Fecha</TableHead>
            <TableHead>Venta</TableHead>
            <TableHead className="w-28 text-right">Importe</TableHead>
            <TableHead className="w-36">Tipo de pago</TableHead>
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
                <TableCell className="whitespace-nowrap text-xs align-top">
                  {formatDateTime(operation.operationDate)}
                </TableCell>
                <TableCell className="max-w-md whitespace-normal break-words text-xs align-top">
                  {describeOperationSale(operation)}
                </TableCell>
                <TableCell className="whitespace-nowrap text-right text-xs align-top tabular-nums">
                  {formatCurrency(operation.totalCharged)}
                </TableCell>
                <TableCell className="whitespace-normal break-words text-xs align-top">
                  {describeOperationPayments(operation)}
                </TableCell>
                <TableCell className="align-top print:hidden">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive"
                    title={`Anular operación #${operation.saleId}`}
                    onClick={() => onCancel(operation)}
                  >
                    <XCircle className="size-4" />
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

import { useEffect, useRef, useState, type FormEvent } from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { AlertCircle, Check, ChevronLeft, ChevronRight, Copy, Printer, Wallet } from 'lucide-react';
import { toast } from 'sonner';

import { ClosingSalesTable } from '@/components/closing/ClosingSalesTable';
import { getDailyClosingReport } from '@/api/reportApi';
import { cancelSale } from '@/api/saleApi';
import {
  describeOperationPayments,
  describeOperationSale,
  formatBrandAndName,
  formatCurrency,
  formatDateTime,
  formatLongDate,
  formatQuantity,
} from '@/lib/closing';

import type {
  DailyClosingOperationResponse,
  DailyClosingReportResponse,
  DrumConsumptionResponse,
  DrumPriceTypeConsumptionResponse,
} from '@/types/report';
import { paymentLabels, shiftLabels } from '@/lib/labels';
import type { PaymentMethod, Shift } from '@/types/common';

const paymentOrder: PaymentMethod[] = ['CASH', 'TRANSFER', 'DEBIT', 'CREDIT', 'QR'];

const priceTypeLabels: Record<string, string> = {
  PARTICULAR: 'Particular',
  SERVICE: 'Service',
  UNCLASSIFIED: 'Sin clasificar',
};

const allShifts: Shift[] = ['MORNING', 'AFTERNOON'];

function todayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function paymentTotal(report: DailyClosingReportResponse | null, method: PaymentMethod): number {
  if (!report) return 0;
  const found = report.paymentsByMethod.find((item) => item.paymentMethod === method);
  return found?.total ?? 0;
}

function visibleShifts(shiftFilter: 'ALL' | Shift): Shift[] {
  return shiftFilter === 'ALL' ? allShifts : [shiftFilter];
}

function operationsForShift(
  report: DailyClosingReportResponse,
  shift: Shift
): DailyClosingOperationResponse[] {
  return report.operations.filter((operation) => operation.shift === shift);
}

function shiftTotal(operations: DailyClosingOperationResponse[]): number {
  return operations.reduce((accumulator, operation) => accumulator + operation.totalCharged, 0);
}

function buildWhatsAppText(
  report: DailyClosingReportResponse,
  shiftFilter: 'ALL' | Shift
): string {
  const totalOperations = report.completedSalesCount + report.completedServicesCount;
  const lines: string[] = [];
  lines.push('📊 *Cierre de Caja - Lubricentro MP*');
  lines.push(`📅 Fecha: ${formatLongDate(report.date)}`);
  lines.push(`🕐 Turno: ${shiftLabels[shiftFilter]}`);
  lines.push('');

  for (const shift of visibleShifts(shiftFilter)) {
    const operations = operationsForShift(report, shift);
    if (operations.length === 0) continue;
    lines.push(`*${shiftLabels[shift]}*`);
    for (const operation of operations) {
      lines.push(
        `${formatDateTime(operation.operationDate)} | ${describeOperationSale(operation)} | ${formatCurrency(operation.totalCharged)} | ${describeOperationPayments(operation)}`
      );
    }
    lines.push(`Total ${shiftLabels[shift]}: ${formatCurrency(shiftTotal(operations))}`);
    lines.push('');
  }

  lines.push(
    `🧾 Operaciones: ${totalOperations} (${report.completedSalesCount} ventas rápidas, ${report.completedServicesCount} services)`
  );
  lines.push(`💰 Total recaudado: ${formatCurrency(report.totalAmount)}`);
  if (report.surchargeTotal > 0) {
    lines.push(`💳 Recargo tarjeta: ${formatCurrency(report.surchargeTotal)}`);
  }
  lines.push('');
  lines.push('*Desglose por medio de pago:*');
  for (const method of paymentOrder) {
    lines.push(`  • ${paymentLabels[method]}: ${formatCurrency(paymentTotal(report, method))}`);
  }

  if (report.drumConsumption.length > 0) {
    lines.push('');
    lines.push('*Litros descontados por tambor:*');
    for (const drum of report.drumConsumption) {
      lines.push(
        `  • ${formatBrandAndName(drum.productName, drum.productBrand)}: ${formatQuantity(drum.consumedLiters, 'LITER')} descontados`
      );
    }
  }

  if (report.drumPriceTypeConsumption.length > 0) {
    lines.push('');
    lines.push('*Ventas de tambores por tarifa:*');
    for (const item of report.drumPriceTypeConsumption) {
      lines.push(
        `  • ${formatBrandAndName(item.productName, item.productBrand)} (${priceTypeLabels[item.priceType ?? 'UNCLASSIFIED']}): ${formatQuantity(item.liters, 'LITER')} - ${formatCurrency(item.amount)}`
      );
    }
  }

  return lines.join('\n');
}

export function DailyClosingPage() {
  const [date, setDate] = useState(todayIso());
  const [shiftFilter, setShiftFilter] = useState<'ALL' | 'MORNING' | 'AFTERNOON'>('ALL');
  const [report, setReport] = useState<DailyClosingReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [generatedAt, setGeneratedAt] = useState('');
  const [copied, setCopied] = useState(false);
  const requestIdRef = useRef(0);

  const [cancelTarget, setCancelTarget] = useState<DailyClosingOperationResponse | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  function shiftDate(baseDate: string, days: number): string {
    const parsed = new Date(`${baseDate || todayIso()}T12:00:00`);
    parsed.setDate(parsed.getDate() + days);
    const year = parsed.getFullYear();
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const day = String(parsed.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  async function loadReport() {
    if (!date) return;
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const shift = shiftFilter === 'ALL' ? undefined : (shiftFilter as Shift);
      const data = await getDailyClosingReport(date, shift);
      if (requestId !== requestIdRef.current) return;
      setReport(data);
      setGeneratedAt(new Date().toLocaleString('es-AR'));
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      const message = err instanceof Error ? err.message : 'No se pudo cargar el cierre de caja.';
      setReport(null);
      setError(message);
      toast.error(message);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    void loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, shiftFilter]);

  function openCancel(operation: DailyClosingOperationResponse) {
    setCancelTarget(operation);
    setCancelReason('');
    setCancelOpen(true);
  }

  async function handleCancel() {
    if (!cancelTarget) return;
    if (!cancelReason.trim()) {
      toast.error('El motivo de anulación es obligatorio.');
      return;
    }
    setCancelling(true);
    try {
      await cancelSale(cancelTarget.saleId, cancelReason.trim());
      toast.success('Operación anulada correctamente.');
      setCancelOpen(false);
      setCancelTarget(null);
      setCancelReason('');
      await loadReport();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo anular la operación.');
    } finally {
      setCancelling(false);
    }
  }

  async function handleCopyWhatsApp() {
    if (!report) {
      toast.error('No hay datos para copiar.');
      return;
    }
    try {
      await navigator.clipboard.writeText(buildWhatsAppText(report, shiftFilter));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Resumen copiado al portapapeles.');
    } catch {
      toast.error('No se pudo copiar el resumen.');
    }
  }

  const totalOperations = (report?.completedSalesCount ?? 0) + (report?.completedServicesCount ?? 0);

  return (
    <div className="flex flex-col gap-6 print:gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cierre de Caja</h1>
          <p className="text-sm text-muted-foreground">
            Ventas del día, resumen de stock y control de tambores.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => window.print()}
            disabled={!report || loading}
          >
            <Printer data-icon="inline-start" />
            Imprimir / Guardar PDF
          </Button>
          <Button onClick={handleCopyWhatsApp} disabled={!report || loading}>
            {copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
            {copied ? 'Copiado' : 'Copiar Resumen para WhatsApp'}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border bg-background p-4 md:flex-row md:items-start md:gap-6 print:hidden">
        <div className="flex flex-col gap-2">
          <Label htmlFor="closing-date">Fecha</Label>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setDate(shiftDate(date, -1))}
              aria-label="Día anterior"
              title="Día anterior"
            >
              <ChevronLeft />
            </Button>
            <Input
              id="closing-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="h-8 w-40 box-border"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setDate(shiftDate(date, 1))}
              aria-label="Día siguiente"
              title="Día siguiente"
            >
              <ChevronRight />
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDate(todayIso())}
              disabled={date === todayIso()}
            >
              Hoy
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label>Turno</Label>
          <ToggleGroup
            value={[shiftFilter]}
            onValueChange={(values) => {
              const next = values[0];
              if (next === 'ALL' || next === 'MORNING' || next === 'AFTERNOON') {
                setShiftFilter(next);
              }
            }}
            variant="outline"
          >
            <ToggleGroupItem value="ALL">Todo el día</ToggleGroupItem>
            <ToggleGroupItem value="MORNING">Turno Mañana</ToggleGroupItem>
            <ToggleGroupItem value="AFTERNOON">Turno Tarde</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index}>
              <CardHeader>
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-7 w-36" />
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : error ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>Error al cargar el cierre</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={() => void loadReport()}>
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      ) : !report ? (
        <Empty className="border bg-background">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Wallet />
            </EmptyMedia>
            <EmptyTitle>Sin datos</EmptyTitle>
            <EmptyDescription>
              No hay información disponible para la fecha seleccionada.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          {/* Encabezado del cierre (solo impresión) */}
          <div className="hidden print:block">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Lubricentro MP
                </p>
                <h2 className="text-xl font-bold tracking-tight">Cierre de Caja</h2>
                <p className="text-sm capitalize text-muted-foreground">
                  {formatLongDate(report.date)}
                </p>
              </div>
              <div className="text-right text-sm">
                <p className="font-medium">{shiftLabels[shiftFilter]}</p>
                <p className="text-muted-foreground">
                  {totalOperations} operaciones ({report.completedSalesCount} ventas,{' '}
                  {report.completedServicesCount} services)
                </p>
                <p className="text-xs text-muted-foreground">
                  Emitido: {generatedAt}
                </p>
              </div>
            </div>
          </div>

          {/* Resumen del día */}
          <div className="rounded-lg border bg-background p-4 print:shadow-none">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Total del día
                </p>
                <p className="text-3xl font-bold tracking-tight tabular-nums">
                  {formatCurrency(report.totalAmount)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {totalOperations} operaciones ({report.completedSalesCount} ventas,{' '}
                  {report.completedServicesCount} services)
                </p>
                {report.surchargeTotal > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Incluye {formatCurrency(report.surchargeTotal)} de recargo por tarjeta de crédito.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {paymentOrder.map((method) => {
                  const total = paymentTotal(report, method);
                  if (total <= 0) return null;
                  return (
                    <div
                      key={method}
                      className="rounded-md border bg-muted/30 px-3 py-1.5 text-xs"
                    >
                      <span className="text-muted-foreground">{paymentLabels[method]}</span>
                      <span className="ml-2 font-semibold tabular-nums">
                        {formatCurrency(total)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Ventas por turno */}
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Ventas del día</h2>
              <p className="text-sm text-muted-foreground">
                Fecha, venta, importe y tipo de pago, separado por turno.
              </p>
            </div>

            {visibleShifts(shiftFilter).map((shift) => {
              const operations = operationsForShift(report, shift);
              return (
                <section key={shift} className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold">{shiftLabels[shift]}</h3>
                    <p className="text-xs text-muted-foreground">
                      {operations.length} operaciones
                    </p>
                  </div>
                  <ClosingSalesTable operations={operations} onCancel={openCancel} />
                </section>
              );
            })}
          </div>

          {/* Consumo de tambores */}
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold tracking-tight">Litros descontados de tambores</h2>
            {report.drumConsumption.length === 0 ? (
              <Card className="print:shadow-none">
                <CardContent className="py-6 text-center text-sm text-muted-foreground">
                  Sin consumo de aceite a granel en el período.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-2">
                {report.drumConsumption.map((drum: DrumConsumptionResponse) => (
                  <Card key={drum.productId} className="print:shadow-none">
                    <CardHeader>
                      <CardDescription>
                        {formatBrandAndName(drum.productName, drum.productBrand)}
                      </CardDescription>
                      <CardTitle className="text-xl">
                        {formatQuantity(drum.consumedLiters, 'LITER')}
                      </CardTitle>
                      <CardDescription>descontados</CardDescription>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Ventas de tambores por tarifa */}
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold tracking-tight">Ventas de tambores por tarifa</h2>
            {report.drumPriceTypeConsumption.length === 0 ? (
              <Card className="print:shadow-none">
                <CardContent className="py-6 text-center text-sm text-muted-foreground">
                  Sin ventas de tambores en el período.
                </CardContent>
              </Card>
            ) : (
              <div className="rounded-md border print:shadow-none">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Producto</TableHead>
                      <TableHead>Tarifa</TableHead>
                      <TableHead className="text-right">Litros</TableHead>
                      <TableHead className="text-right">Importe</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {report.drumPriceTypeConsumption.map(
                      (item: DrumPriceTypeConsumptionResponse) => (
                        <TableRow key={`${item.productId}-${item.priceType ?? 'UNCLASSIFIED'}`}>
                          <TableCell>
                            {formatBrandAndName(item.productName, item.productBrand)}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={item.priceType === 'SERVICE' ? 'default' : 'outline'}
                              className="text-xs"
                            >
                              {priceTypeLabels[item.priceType ?? 'UNCLASSIFIED']}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatQuantity(item.liters, 'LITER')}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatCurrency(item.amount)}
                          </TableCell>
                        </TableRow>
                      )
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </>
      )}

      <AlertDialog
        open={cancelOpen}
        onOpenChange={(open) => {
          setCancelOpen(open);
          if (!open) {
            setCancelReason('');
          }
        }}
      >
        <AlertDialogContent className="sm:max-w-md">
          <form
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              if (!cancelReason.trim()) {
                return;
              }
              void handleCancel();
            }}
            className="flex flex-col gap-4"
          >
            <AlertDialogHeader>
              <AlertDialogTitle>Anular operación</AlertDialogTitle>
              <AlertDialogDescription>
                {cancelTarget
                  ? `Vas a anular la operación #${cancelTarget.saleId}. Se devolverán filtros y litros al stock.`
                  : 'Anular operación'}
              </AlertDialogDescription>
            </AlertDialogHeader>

            <FieldGroup>
              <Field data-invalid={!cancelReason.trim() ? true : undefined}>
                <FieldLabel htmlFor="cancel-reason">Motivo de anulación *</FieldLabel>
                <Textarea
                  id="cancel-reason"
                  value={cancelReason}
                  onChange={(event) => setCancelReason(event.target.value)}
                  placeholder="Ej. Error de carga, cliente desistió"
                  rows={3}
                  aria-invalid={!cancelReason.trim()}
                />
                {!cancelReason.trim() && (
                  <FieldError>Ingresá un motivo para confirmar la anulación.</FieldError>
                )}
              </Field>
            </FieldGroup>

            <AlertDialogFooter>
              <AlertDialogCancel type="button" disabled={cancelling}>
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                type="submit"
                variant="destructive"
                disabled={cancelling || !cancelReason.trim()}
              >
                {cancelling && <Spinner data-icon="inline-start" />}
                {cancelling ? 'Anulando...' : 'Confirmar anulación'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

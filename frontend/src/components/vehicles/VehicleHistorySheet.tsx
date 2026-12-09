import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Copy, History, Wrench } from 'lucide-react';

import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

import { getVehicleServiceHistory } from '@/api/vehicleApi';
import { usePosStore } from '@/store/usePosStore';

import type { VehicleResponse } from '@/types/vehicle';
import type { SaleResponse } from '@/types/sale';

interface VehicleHistorySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle: VehicleResponse | null;
}

import { currencyFormatter } from '@/lib/currency';

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function serviceSummary(service: SaleResponse): string {
  const plate = service.vehicleService?.licensePlate ?? '';
  const km = service.vehicleService?.mileage;
  const items = service.items.map((item) => `${item.description} x${item.quantity}`).join(', ');
  const notes = service.vehicleService?.technicalNotes ?? service.notes ?? '';
  return [
    `Patente: ${plate}`,
    `Fecha: ${formatDate(service.operationDate)}`,
    `Kilometraje: ${km != null ? km : '-'}`,
    `Ítems / Repuestos: ${items || '-'}`,
    `Próximo cambio: ${notes || '-'}`,
  ].join('\n');
}

export function VehicleHistorySheet({ open, onOpenChange, vehicle }: VehicleHistorySheetProps) {
  const navigate = useNavigate();
  const [history, setHistory] = useState<SaleResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!open || !vehicle) return;
    let active = true;
    setHistory([]);
    setError(null);
    setLoading(true);
    void getVehicleServiceHistory(vehicle.id)
      .then((data) => {
        if (!active) return;
        const sorted = [...data].sort(
          (a, b) => new Date(b.operationDate).getTime() - new Date(a.operationDate).getTime()
        );
        setHistory(sorted);
      })
      .catch((err) => {
        if (active) {
          const message = err instanceof Error ? err.message : 'No se pudo cargar el historial.';
          setError(message);
          toast.error(message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, vehicle, reloadTick]);

  const handleCopyService = useCallback(async (service: SaleResponse) => {
    const text = serviceSummary(service);
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Ficha copiada al portapapeles.');
    } catch {
      toast.error('No se pudo copiar la ficha.');
    }
  }, []);

  async function handleCopyCard() {
    if (history.length === 0) {
      toast.error('No hay services registrados para copiar.');
      return;
    }
    await handleCopyService(history[0]);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>Historial de services</SheetTitle>
          <SheetDescription>
            {vehicle ? `${vehicle.licensePlate} — ${vehicle.brandModel}` : 'Vehículo'}
          </SheetDescription>
        </SheetHeader>

        {vehicle && (
          <div className="flex flex-col gap-3 px-4">
            <div className="rounded-md bg-muted/50 p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="font-mono">{vehicle.licensePlate}</Badge>
                <span className="font-medium">{vehicle.brandModel}</span>
              </div>
              <p className="mt-1 text-muted-foreground">
                Dueño: {vehicle.ownerName ?? '-'} · Teléfono: {vehicle.phone ?? '-'}
              </p>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  const pos = usePosStore.getState();
                  pos.setOperationType('SERVICE');
                  pos.setSelectedVehicle(vehicle);
                  onOpenChange(false);
                  navigate('/mostrador');
                }}
              >
                <Wrench data-icon="inline-start" />
                Nuevo service
              </Button>
              <Button variant="outline" size="sm" onClick={handleCopyCard} disabled={loading || history.length === 0}>
                <Copy data-icon="inline-start" />
                Copiar última ficha
              </Button>
            </div>
          </div>
        )}

        <Separator />

        <div className="flex-1 overflow-auto px-4 pb-4">
          {loading ? (
            <div className="flex flex-col gap-3 pt-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-24 w-full" />
              ))}
            </div>
          ) : error ? (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>Error al cargar historial</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
              <AlertAction>
                <Button variant="outline" size="sm" onClick={() => setReloadTick((tick) => tick + 1)}>
                  Reintentar
                </Button>
              </AlertAction>
            </Alert>
          ) : history.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <History />
                </EmptyMedia>
                <EmptyTitle>Sin services registrados</EmptyTitle>
                <EmptyDescription>
                  Este vehículo todavía no tiene services realizados.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="flex flex-col gap-4">
              {history.map((service) => (
                <div key={service.id} className="rounded-lg border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {formatDate(service.operationDate)}
                      </Badge>
                      {service.vehicleService?.mileage != null && (
                        <span className="text-xs text-muted-foreground">
                          {service.vehicleService.mileage.toLocaleString('es-AR')} km
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums">
                        {currencyFormatter.format(service.totalCharged)}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Copiar ficha de este service"
                        onClick={() => void handleCopyService(service)}
                      >
                        <Copy />
                      </Button>
                    </div>
                  </div>

                  {service.items.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs font-semibold uppercase text-muted-foreground">
                        Filtros / Ítems utilizados
                      </p>
                      <ul className="mt-1 flex flex-col gap-1 text-sm">
                        {service.items.map((item) => (
                          <li key={item.id} className="flex justify-between gap-2">
                            <span>{item.description}</span>
                            <span className="tabular-nums text-muted-foreground">
                              x{item.quantity}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {(service.vehicleService?.technicalNotes || service.notes) && (
                    <div className="mt-3">
                      <p className="text-xs font-semibold uppercase text-muted-foreground">
                        Notas técnicas / próximo service
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm">
                        {service.vehicleService?.technicalNotes ?? service.notes}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
import { useEffect, useState } from 'react';
import { Copy, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatServiceQuote } from '@/lib/quoteFormatter';

import type { PosCartItem } from '@/store/usePosStore';
import type { VehicleResponse } from '@/types/vehicle';

interface CopyServiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: PosCartItem[];
  baseTotal: number;
  selectedVehicle: VehicleResponse | null;
}

function getDefaultVehicleLabel(vehicle: VehicleResponse | null): string {
  if (!vehicle) return '';
  return vehicle.brandModel.trim();
}

export function CopyServiceDialog({
  open,
  onOpenChange,
  items,
  baseTotal,
  selectedVehicle,
}: CopyServiceDialogProps) {
  const [includeProductCodes, setIncludeProductCodes] = useState(false);
  const [includePreventiveChecks, setIncludePreventiveChecks] = useState(true);
  const [vehicleLabel, setVehicleLabel] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!open) return;
    const initialVehicle = getDefaultVehicleLabel(selectedVehicle);
    setVehicleLabel(initialVehicle);
    setMessage(
      formatServiceQuote({
        items,
        baseTotal,
        vehicleLabel: initialVehicle,
        includeProductCodes,
        includePreventiveChecks,
      })
    );
  }, [open, items, baseTotal, selectedVehicle]);

  function regenerateMessage(
    nextVehicle: string,
    nextIncludeCodes: boolean,
    nextIncludeChecks: boolean
  ) {
    setMessage(
      formatServiceQuote({
        items,
        baseTotal,
        vehicleLabel: nextVehicle,
        includeProductCodes: nextIncludeCodes,
        includePreventiveChecks: nextIncludeChecks,
      })
    );
  }

  async function handleCopy() {
    if (!message.trim()) {
      toast.error('No hay contenido para copiar.');
      return;
    }
    try {
      await navigator.clipboard.writeText(message);
      toast.success('Detalle de service copiado al portapapeles.');
      onOpenChange(false);
    } catch {
      toast.error('No se pudo copiar al portapapeles.');
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Copiar detalle de service</DialogTitle>
          <DialogDescription>
            Revisá o editá el mensaje antes de copiarlo para enviar por WhatsApp.
            Los precios se redondean hacia arriba de a $ 1.000.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="service-vehicle-input">Vehículo (opcional)</Label>
            <Input
              id="service-vehicle-input"
              placeholder="Ej: Peugeot 208 1.6"
              value={vehicleLabel}
              onChange={(event) => {
                const value = event.target.value;
                setVehicleLabel(value);
                regenerateMessage(value, includeProductCodes, includePreventiveChecks);
              }}
            />
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <Checkbox
                id="include-product-codes"
                checked={includeProductCodes}
                onCheckedChange={(checked) => {
                  const next = checked === true;
                  setIncludeProductCodes(next);
                  regenerateMessage(vehicleLabel, next, includePreventiveChecks);
                }}
              />
              <Label htmlFor="include-product-codes" className="cursor-pointer font-normal">
                Incluir códigos de producto
              </Label>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="include-preventive-checks"
                checked={includePreventiveChecks}
                onCheckedChange={(checked) => {
                  const next = checked === true;
                  setIncludePreventiveChecks(next);
                  regenerateMessage(vehicleLabel, includeProductCodes, next);
                }}
              />
              <Label htmlFor="include-preventive-checks" className="cursor-pointer font-normal">
                Incluir controles preventivos
              </Label>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="service-quote-textarea">Mensaje</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  regenerateMessage(
                    vehicleLabel,
                    includeProductCodes,
                    includePreventiveChecks
                  )
                }
              >
                <RotateCcw data-icon="inline-start" />
                Regenerar
              </Button>
            </div>
            <Textarea
              id="service-quote-textarea"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={12}
              className="max-h-80 font-mono text-xs"
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="button" onClick={() => void handleCopy()}>
            <Copy data-icon="inline-start" />
            Copiar mensaje
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

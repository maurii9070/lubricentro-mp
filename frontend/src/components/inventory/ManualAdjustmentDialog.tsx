import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

import { Minus, Plus } from 'lucide-react';

import { listOpenOilDrums } from '@/api/oilDrumApi';
import { registerManualAdjustment } from '@/api/stockMovementApi';
import { isLooseOilCategory } from '@/constants/categories';
import { toast } from 'sonner';

import type { ProductResponse } from '@/types/product';
import type { StockLocation } from '@/types/stockMovement';

interface ManualAdjustmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductResponse | null;
  onCompleted: () => void;
}

type AdjustmentOperation = 'add' | 'subtract';

const locationLabels: Record<StockLocation, string> = {
  LOCAL: 'Mostrador',
  WAREHOUSE: 'Depósito',
  OPEN_DRUM: 'Tambor abierto',
};

export function ManualAdjustmentDialog({
  open,
  onOpenChange,
  product,
  onCompleted,
}: ManualAdjustmentDialogProps) {
  const isDrum = isLooseOilCategory(product?.categoryName);
  const [location, setLocation] = useState<StockLocation>('LOCAL');
  const [operation, setOperation] = useState<AdjustmentOperation>('add');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [drumLiters, setDrumLiters] = useState<number | null>(null);

  useEffect(() => {
    if (open) {
      setLocation('LOCAL');
      setOperation('add');
      setAmount('');
      setReason('');
      setDrumLiters(null);
      if (product && isLooseOilCategory(product.categoryName)) {
        void listOpenOilDrums()
          .then((drums) => {
            const total = drums
              .filter((d) => d.productId === product.id)
              .reduce((acc, d) => acc + d.remainingLiters, 0);
            setDrumLiters(total);
          })
          .catch(() => setDrumLiters(null));
      }
    }
  }, [open, product]);

  const isDrumLocation = location === 'OPEN_DRUM';
  const parsedAmount = Number(amount.replace(',', '.'));
  const hasValidAmount = amount.trim() !== '' && !Number.isNaN(parsedAmount) && parsedAmount > 0;
  const delta = hasValidAmount ? (operation === 'subtract' ? -parsedAmount : parsedAmount) : 0;
  const currentStock =
    location === 'LOCAL' ? (product?.localStock ?? 0) : (product?.warehouseStock ?? 0);
  const previewStock = isDrumLocation ? null : currentStock + delta;
  const previewIsNegative = previewStock !== null && previewStock < 0;

  function formatAmount(value: number): string {
    return value.toLocaleString('es-AR', {
      minimumFractionDigits: isDrumLocation ? 2 : 0,
      maximumFractionDigits: isDrumLocation ? 2 : 0,
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product) return;
    if (!reason.trim()) {
      toast.error('El motivo del ajuste es obligatorio.');
      return;
    }
    if (!hasValidAmount) {
      toast.error('La cantidad del ajuste debe ser mayor a cero.');
      return;
    }
    if (!isDrumLocation && !Number.isInteger(parsedAmount)) {
      toast.error('El ajuste debe ser un número entero.');
      return;
    }
    if (previewIsNegative) {
      toast.error(`El ajuste dejaría el ${locationLabels[location].toLowerCase()} en negativo. Disponible: ${currentStock}.`);
      return;
    }
    setSubmitting(true);
    try {
      await registerManualAdjustment({
        productId: product.id,
        location,
        quantityDelta: delta,
        reason: reason.trim(),
      });
      toast.success('Ajuste manual registrado correctamente.');
      onCompleted();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo registrar el ajuste.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ajuste manual</DialogTitle>
          <DialogDescription>
            Corregí diferencias de conteo físico para {product?.name ?? 'el producto'}.
            Elegí sumar o restar y la cantidad. No reemplaza al ingreso de compra ni al traslado.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel>Ubicación</FieldLabel>
              <Select
                value={location}
                onValueChange={(value) => setLocation(value as StockLocation)}
                items={[
                  { value: 'LOCAL', label: 'Mostrador' },
                  { value: 'WAREHOUSE', label: 'Depósito' },
                  ...(isDrum ? [{ value: 'OPEN_DRUM', label: 'Tambor abierto (litros)' }] : []),
                ]}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="LOCAL">Mostrador</SelectItem>
                    <SelectItem value="WAREHOUSE">Depósito</SelectItem>
                    {isDrum && <SelectItem value="OPEN_DRUM">Tambor abierto (litros)</SelectItem>}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel>Operación</FieldLabel>
              <ToggleGroup
                value={[operation]}
                onValueChange={(values) => {
                  const next = values[0] as AdjustmentOperation | undefined;
                  if (next) setOperation(next);
                }}
                variant="outline"
                className="grid w-full grid-cols-2"
              >
                <ToggleGroupItem
                  value="add"
                  className="w-full data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground"
                >
                  <Plus data-icon="inline-start" />
                  Sumar
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="subtract"
                  className="w-full data-pressed:border-destructive/40 data-pressed:bg-destructive/15 data-pressed:text-destructive"
                >
                  <Minus data-icon="inline-start" />
                  Restar
                </ToggleGroupItem>
              </ToggleGroup>
            </Field>

            <Field>
              <FieldLabel htmlFor="adjustment-amount">
                Cantidad {isDrumLocation ? '(litros)' : '(unidades)'} *
              </FieldLabel>
              <Input
                id="adjustment-amount"
                type="text"
                inputMode={isDrumLocation ? 'decimal' : 'numeric'}
                placeholder={isDrumLocation ? 'Ej. 5,50' : 'Ej. 3'}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </Field>

            {isDrumLocation ? (
              <div className="rounded-md border bg-muted/40 p-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Tambor abierto</span>
                  <span className="tabular-nums">
                    {drumLiters != null ? `${formatAmount(drumLiters)} L` : 'Sin tambor abierto'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-md border bg-muted/40 p-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{locationLabels[location]}</span>
                  <span className={cn('tabular-nums', previewIsNegative && 'font-medium text-destructive')}>
                    {formatAmount(currentStock)}
                    {hasValidAmount ? ` → ${formatAmount(previewStock ?? currentStock)}` : ''}
                  </span>
                </div>
              </div>
            )}

            <Field>
              <FieldLabel htmlFor="adjustment-reason">Motivo *</FieldLabel>
              <Input
                id="adjustment-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Ej. Conteo físico, merma, rotura"
              />
            </Field>
          </FieldGroup>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={submitting || !hasValidAmount || !reason.trim() || previewIsNegative}
            >
              {submitting ? <Spinner data-icon="inline-start" /> : null}
              {submitting ? 'Registrando...' : 'Registrar ajuste'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

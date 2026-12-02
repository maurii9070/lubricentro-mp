import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { Minus, Plus } from 'lucide-react';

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

  useEffect(() => {
    if (open) {
      setLocation('LOCAL');
      setOperation('add');
      setAmount('');
      setReason('');
    }
  }, [open]);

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

  async function handleSubmit() {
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

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Ubicación</Label>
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
                <SelectItem value="LOCAL">Mostrador</SelectItem>
                <SelectItem value="WAREHOUSE">Depósito</SelectItem>
                {isDrum && <SelectItem value="OPEN_DRUM">Tambor abierto (litros)</SelectItem>}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Operación</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={operation === 'add' ? 'default' : 'outline'}
                onClick={() => setOperation('add')}
              >
                <Plus className="size-4" />
                Sumar
              </Button>
              <Button
                type="button"
                variant={operation === 'subtract' ? 'default' : 'outline'}
                onClick={() => setOperation('subtract')}
              >
                <Minus className="size-4" />
                Restar
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="adjustment-amount">
              Cantidad {isDrumLocation ? '(litros)' : '(unidades)'} *
            </Label>
            <Input
              id="adjustment-amount"
              type="text"
              inputMode={isDrumLocation ? 'decimal' : 'numeric'}
              placeholder={isDrumLocation ? 'Ej. 5,50' : 'Ej. 3'}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>

          {isDrumLocation ? (
            <p className="rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">
              El ajuste se aplica a los litros del tambor abierto de este producto.
            </p>
          ) : (
            <div className="rounded-md border bg-muted/40 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{locationLabels[location]}</span>
                <span className={`tabular-nums ${previewIsNegative ? 'font-medium text-destructive' : ''}`}>
                  {formatAmount(currentStock)}
                  {hasValidAmount ? ` → ${formatAmount(previewStock ?? currentStock)}` : ''}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="adjustment-reason">Motivo *</Label>
            <Input
              id="adjustment-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Ej. Conteo físico, merma, rotura"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting || !hasValidAmount || !reason.trim() || previewIsNegative}
          >
            {submitting ? 'Registrando...' : 'Registrar ajuste'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

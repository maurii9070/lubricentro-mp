import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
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

import { transferStock } from '@/api/productApi';
import { toast } from 'sonner';

import type { ProductResponse, TransferStockRequest } from '@/types/product';

interface TransferStockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductResponse | null;
  onCompleted: () => void;
}

type TransferOrigin = TransferStockRequest['fromLocation'];

const originLabels: Record<TransferOrigin, string> = {
  WAREHOUSE: 'Depósito',
  LOCAL: 'Mostrador',
};

const destinationLabels: Record<TransferOrigin, string> = {
  WAREHOUSE: 'mostrador',
  LOCAL: 'depósito',
};

export function TransferStockDialog({
  open,
  onOpenChange,
  product,
  onCompleted,
}: TransferStockDialogProps) {
  const [fromLocation, setFromLocation] = useState<TransferOrigin>('WAREHOUSE');
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const available =
    fromLocation === 'WAREHOUSE' ? (product?.warehouseStock ?? 0) : (product?.localStock ?? 0);
  const originLabel = originLabels[fromLocation];
  const destinationLabel = destinationLabels[fromLocation];

  useEffect(() => {
    if (open) {
      const defaultOrigin: TransferOrigin =
        (product?.warehouseStock ?? 0) > 0 ? 'WAREHOUSE' : 'LOCAL';
      setFromLocation(defaultOrigin);
      setQuantity(1);
    }
  }, [open, product]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product) return;
    if (!quantity || quantity <= 0) {
      toast.error('La cantidad debe ser mayor a cero.');
      return;
    }
    if (!Number.isInteger(quantity)) {
      toast.error('La cantidad debe ser un número entero.');
      return;
    }
    if (quantity > available) {
      toast.error(`No hay stock suficiente en ${originLabel.toLowerCase()}. Disponible: ${available}.`);
      return;
    }
    setSubmitting(true);
    try {
      await transferStock(product.id, { quantity, fromLocation });
      toast.success('Traslado realizado correctamente.');
      onCompleted();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo realizar el traslado.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Trasladar stock</DialogTitle>
          <DialogDescription>
            Mover unidades entre mostrador y depósito para {product?.name ?? 'el producto'}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel>Dirección</FieldLabel>
              <Select
                value={fromLocation}
                onValueChange={(value) => setFromLocation(value as TransferOrigin)}
                items={[
                  { value: 'WAREHOUSE', label: 'Depósito → Mostrador' },
                  { value: 'LOCAL', label: 'Mostrador → Depósito' },
                ]}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="WAREHOUSE">Depósito → Mostrador</SelectItem>
                    <SelectItem value="LOCAL">Mostrador → Depósito</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <div className="rounded-md border bg-muted/40 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Mostrador</span>
                <span className="tabular-nums">{product?.localStock ?? 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Depósito</span>
                <span className="tabular-nums">{product?.warehouseStock ?? 0}</span>
              </div>
            </div>

            <Field data-invalid={quantity > available || quantity <= 0 ? true : undefined}>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="transfer-quantity">Cantidad *</FieldLabel>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  disabled={available <= 0 || submitting}
                  onClick={() => setQuantity(available)}
                >
                  Todo ({available})
                </Button>
              </div>
              <Input
                id="transfer-quantity"
                type="number"
                min={1}
                max={available > 0 ? available : undefined}
                step={1}
                value={quantity}
                aria-invalid={quantity > available || quantity <= 0}
                onChange={(event) => setQuantity(Number(event.target.value))}
              />
              {quantity > available ? (
                <FieldError>
                  No hay stock suficiente en {originLabel.toLowerCase()}. Disponible: {available}.
                </FieldError>
              ) : (
                <FieldDescription>
                  Se mueven del {originLabel.toLowerCase()} al {destinationLabel}. Disponible en{' '}
                  {originLabel.toLowerCase()}: {available}.
                </FieldDescription>
              )}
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
              disabled={submitting || !quantity || quantity <= 0 || !Number.isInteger(quantity) || quantity > available}
            >
              {submitting ? <Spinner data-icon="inline-start" /> : null}
              {submitting ? 'Trasladando...' : 'Trasladar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

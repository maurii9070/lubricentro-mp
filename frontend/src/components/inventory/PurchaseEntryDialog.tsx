import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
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

import { registerPurchaseEntry } from '@/api/stockMovementApi';
import { toast } from 'sonner';

import type { ProductResponse } from '@/types/product';
import type { StockLocation } from '@/types/stockMovement';

interface PurchaseEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductResponse | null;
  onCompleted: () => void;
}

export function PurchaseEntryDialog({
  open,
  onOpenChange,
  product,
  onCompleted,
}: PurchaseEntryDialogProps) {
  const [location, setLocation] = useState<StockLocation>('WAREHOUSE');
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setLocation('WAREHOUSE');
      setQuantity(1);
      setReason('');
    }
  }, [open]);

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
    setSubmitting(true);
    try {
      await registerPurchaseEntry({
        productId: product.id,
        location,
        quantity,
        reason: reason.trim() ? reason.trim() : null,
      });
      toast.success('Ingreso de compra registrado correctamente.');
      onCompleted();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo registrar el ingreso.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ingreso de compra</DialogTitle>
          <DialogDescription>
            Sumá mercadería recibida de proveedor para {product?.name ?? 'el producto'}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {product ? (
            <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
              Stock actual: <span className="font-medium text-foreground">Mostrador {product.localStock}</span> ·{' '}
              <span className="font-medium text-foreground">Depósito {product.warehouseStock}</span>
            </p>
          ) : null}

          <FieldGroup>
            <Field>
              <FieldLabel>Destino</FieldLabel>
              <Select
                value={location}
                onValueChange={(value) => setLocation(value as StockLocation)}
                items={[
                  { value: 'LOCAL', label: 'Mostrador' },
                  { value: 'WAREHOUSE', label: 'Depósito' },
                ]}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="LOCAL">Mostrador</SelectItem>
                    <SelectItem value="WAREHOUSE">Depósito</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription>
                Elegí en qué ubicación ingresar la mercadería.
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="entry-quantity">Cantidad *</FieldLabel>
              <Input
                id="entry-quantity"
                type="number"
                min={1}
                step={1}
                value={quantity}
                onChange={(event) => setQuantity(Number(event.target.value))}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="entry-reason">Motivo / Remito (opcional)</FieldLabel>
              <Input
                id="entry-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Ej. Remito 1234"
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
            <Button type="submit" disabled={submitting}>
              {submitting ? <Spinner data-icon="inline-start" /> : null}
              {submitting ? 'Registrando...' : 'Registrar ingreso'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

import { isLooseOilCategory } from '@/constants/categories';

import type { ProductResponse } from '@/types/product';
import type { OpenOilDrumRequest } from '@/types/oilDrum';

interface OpenOilDrumDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: ProductResponse[];
  onCreate: (request: OpenOilDrumRequest) => Promise<void>;
}

const QUICK_CAPACITIES = [200, 205, 208];

export function OpenOilDrumDialog({
  open,
  onOpenChange,
  products,
  onCreate,
}: OpenOilDrumDialogProps) {
  const [productId, setProductId] = useState<string>('');
  const [capacity, setCapacity] = useState<string>('200');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const availableProducts = products.filter(
    (product) => product.active && isLooseOilCategory(product.categoryName) && product.localStock >= 1
  );

  const productItems = availableProducts.map((product) => ({
    value: String(product.id),
    label: `${product.name}${product.brand ? ` (${product.brand})` : ''} — stock: ${product.localStock}`,
  }));

  const parsedCapacity = Number(capacity);
  const productError = submitted && !productId ? 'Seleccioná un aceite de tambor.' : null;
  const capacityError =
    submitted && (!Number.isFinite(parsedCapacity) || parsedCapacity <= 0)
      ? 'Ingresá una capacidad mayor a 0 litros.'
      : null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!productId || !Number.isFinite(parsedCapacity) || parsedCapacity <= 0) {
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        productId: Number(productId),
        capacityLiters: parsedCapacity,
        notes: notes.trim() || null,
      });
      setProductId('');
      setCapacity('200');
      setNotes('');
      setSubmitted(false);
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Abrir tambor nuevo</DialogTitle>
          <DialogDescription>
            Seleccioná el aceite de tambor disponible y la capacidad del tambor.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FieldGroup>
            <Field data-invalid={productError ? true : undefined}>
              <FieldLabel htmlFor="oil-drum-product">Producto</FieldLabel>
              <Select
                value={productId}
                onValueChange={(value) => setProductId(value ?? '')}
                items={productItems}
              >
                <SelectTrigger id="oil-drum-product" className="w-full" aria-invalid={Boolean(productError)}>
                  <SelectValue placeholder="Seleccioná un aceite de tambor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {availableProducts.map((product) => (
                      <SelectItem key={product.id} value={String(product.id)}>
                        {product.name} {product.brand ? `(${product.brand})` : ''} — stock: {product.localStock}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {availableProducts.length === 0 && (
                <FieldDescription>
                  No hay aceites de tambor con stock disponible.
                </FieldDescription>
              )}
              <FieldError>{productError}</FieldError>
            </Field>

            <Field data-invalid={capacityError ? true : undefined}>
              <FieldLabel htmlFor="oil-drum-capacity">Capacidad (litros)</FieldLabel>
              <ToggleGroup
                value={QUICK_CAPACITIES.includes(parsedCapacity) ? [String(parsedCapacity)] : []}
                onValueChange={(values) => {
                  const next = values[0];
                  if (next) {
                    setCapacity(next);
                  }
                }}
                variant="outline"
                size="sm"
              >
                {QUICK_CAPACITIES.map((value) => (
                  <ToggleGroupItem key={value} value={String(value)}>
                    {value} L
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <Input
                id="oil-drum-capacity"
                type="number"
                min={0.01}
                step="0.01"
                value={capacity}
                onChange={(event) => setCapacity(event.target.value)}
                placeholder="Capacidad en litros"
                aria-invalid={Boolean(capacityError)}
              />
              <FieldError>{capacityError}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="oil-drum-notes">Nota (opcional)</FieldLabel>
              <Input
                id="oil-drum-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder='Ej. "Tambor nuevo Petronas"'
                maxLength={255}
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
              {submitting && <Spinner data-icon="inline-start" />}
              {submitting ? 'Abriendo...' : 'Confirmar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

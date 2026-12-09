import { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { CurrencyInput } from '@/components/ui/currency-input';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { currencyFormatter } from '@/lib/currency';

import type { PosCartItem } from '@/store/usePosStore';

interface CartItemsTableProps {
  items: PosCartItem[];
  onUpdateQuantity: (key: string, quantity: number) => void;
  onUpdateUnitPrice: (key: string, unitPrice: number) => void;
  onRemove: (key: string) => void;
}

function QuantityStepper({
  quantity,
  isDrumOil,
  description,
  onChange,
}: {
  quantity: number;
  isDrumOil: boolean;
  description: string;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(quantity));

  useEffect(() => {
    setDraft(String(quantity));
  }, [quantity]);

  const step = isDrumOil ? 0.5 : 1;
  const min = isDrumOil ? 0.1 : 1;

  function commit(nextValue: number) {
    const rounded = Math.round(nextValue * 100) / 100;
    onChange(rounded);
    setDraft(String(rounded));
  }

  return (
    <div className="ml-auto flex items-center justify-end gap-1">
      <Button
        type="button"
        variant="outline"
        size="icon-xs"
        onClick={() => commit(Math.max(min, quantity - step))}
        disabled={quantity <= min}
        aria-label={`Disminuir cantidad de ${description}`}
      >
        <Minus />
      </Button>
      <Input
        type="number"
        min={min}
        step={isDrumOil ? '0.1' : '1'}
        inputMode={isDrumOil ? 'decimal' : 'numeric'}
        value={draft}
        aria-label={`Cantidad de ${description}`}
        aria-invalid={quantity <= 0}
        onChange={(event) => {
          const raw = event.target.value;
          setDraft(raw);
          if (raw === '') {
            onChange(0);
            return;
          }
          const parsed = Number(raw);
          if (!Number.isNaN(parsed) && parsed >= 0) {
            onChange(Math.round(parsed * 100) / 100);
          }
        }}
        onBlur={() => {
          if (draft === '' || Number(draft) <= 0) {
            setDraft(String(quantity));
          }
        }}
        className="h-7 w-16 text-right tabular-nums"
      />
      <Button
        type="button"
        variant="outline"
        size="icon-xs"
        onClick={() => commit(quantity + step)}
        aria-label={`Aumentar cantidad de ${description}`}
      >
        <Plus />
      </Button>
    </div>
  );
}

export function CartItemsTable({
  items,
  onUpdateQuantity,
  onUpdateUnitPrice,
  onRemove,
}: CartItemsTableProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        No hay ítems en el carrito. Buscá un producto o agregá un ítem libre.
      </div>
    );
  }

  return (
    <div className="rounded-lg border">
      <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="min-w-40">Ítem</TableHead>
          <TableHead className="w-36 min-w-36 text-right">Cantidad</TableHead>
          <TableHead className="w-36 min-w-36 text-right">Precio unit. (ARS)</TableHead>
          <TableHead className="w-28 min-w-28 text-right">Subtotal</TableHead>
          <TableHead className="w-10" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => {
          const subtotal = item.quantity * item.unitPrice;
          return (
            <TableRow key={item.key}>
              <TableCell>
                <div className="flex flex-col">
                  <span className="font-medium">{item.description}</span>
                  {item.isDrumOil && item.priceType && (
                    <span className="text-xs text-muted-foreground">
                      Tarifa: {item.priceType === 'SERVICE' ? 'Service' : 'Particular'}
                    </span>
                  )}
                  {item.isDrumOil && item.drumRemainingLiters != null && (
                    <span className="text-xs text-muted-foreground">
                      Tambor abierto: {item.drumRemainingLiters} L
                    </span>
                  )}
                  {item.isDrumOil &&
                    item.drumRemainingLiters != null &&
                    item.quantity > item.drumRemainingLiters && (
                      <span className="text-xs text-destructive">
                        Supera el tambor abierto ({item.drumRemainingLiters} L)
                      </span>
                    )}
                </div>
              </TableCell>
              <TableCell className="text-right">
                <QuantityStepper
                  quantity={item.quantity}
                  isDrumOil={item.isDrumOil}
                  description={item.description}
                  onChange={(value) => onUpdateQuantity(item.key, value)}
                />
              </TableCell>
              <TableCell className="text-right">
                <CurrencyInput
                  value={item.unitPrice}
                  onChange={(value) => onUpdateUnitPrice(item.key, value)}
                  ariaLabel={`Precio unitario de ${item.description}`}
                  className="ml-auto h-7 w-36"
                />
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {currencyFormatter.format(subtotal)}
              </TableCell>
              <TableCell>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onRemove(item.key)}
                  aria-label="Quitar ítem"
                >
                  <X />
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
      </Table>
    </div>
  );
}
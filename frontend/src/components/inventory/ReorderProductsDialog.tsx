import { useEffect, useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group';

import { reorderProducts } from '@/api/productApi';
import { isShelfOrderedCategory } from '@/constants/categories';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Search, X } from 'lucide-react';

import type { ProductResponse } from '@/types/product';

interface ReorderProductsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: ProductResponse[];
  onSaved: () => Promise<void>;
}

interface PositionInputProps {
  position: number;
  maxPosition: number;
  productLabel: string;
  onMoveTo: (targetIndex: number) => void;
}

function PositionInput({ position, maxPosition, productLabel, onMoveTo }: PositionInputProps) {
  const [value, setValue] = useState(String(position));

  useEffect(() => {
    setValue(String(position));
  }, [position]);

  function commitPosition() {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed)) {
      setValue(String(position));
      return;
    }
    const clamped = Math.max(1, Math.min(maxPosition, parsed));
    if (clamped !== position) {
      onMoveTo(clamped - 1);
    } else {
      setValue(String(position));
    }
  }

  return (
    <Input
      type="number"
      min={1}
      max={maxPosition}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commitPosition();
        }
      }}
      onBlur={() => setValue(String(position))}
      aria-label={`Posición de ${productLabel}`}
      className="h-8 w-16 shrink-0 text-center font-mono text-xs"
    />
  );
}

export function ReorderProductsDialog({
  open,
  onOpenChange,
  products,
  onSaved,
}: ReorderProductsDialogProps) {
  const shelfProducts = useMemo(
    () => products.filter((product) => isShelfOrderedCategory(product.categoryName)),
    [products]
  );

  const [items, setItems] = useState<ProductResponse[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setItems(shelfProducts);
    setSearchQuery('');
  }, [open, shelfProducts]);

  const hasUnsavedChanges = useMemo(
    () =>
      items.length !== shelfProducts.length ||
      items.some((item, index) => item.id !== shelfProducts[index]?.id),
    [items, shelfProducts]
  );

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const indexed = items.map((product, index) => ({ product, index }));
    if (!query) return indexed;
    return indexed.filter(
      ({ product }) =>
        product.name.toLowerCase().includes(query) ||
        (product.code?.toLowerCase().includes(query) ?? false) ||
        product.categoryName.toLowerCase().includes(query)
    );
  }, [items, searchQuery]);

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function moveTo(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex || toIndex < 0 || toIndex >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }

  async function handleSave() {
    setSaving(true);
    try {
      await reorderProducts(items.map((product) => product.id));
      toast.success('Orden guardado correctamente.');
      await onSaved();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el orden.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ordenar filtros, lámparas y kits</DialogTitle>
          <DialogDescription>
            Ajustá el orden para que coincida con los estantes. Los cambios se guardan todos
            juntos al confirmar.
          </DialogDescription>
        </DialogHeader>

        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No hay productos de filtros, lámparas ni kits para ordenar.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            <InputGroup>
              <InputGroupAddon align="inline-start">
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por código, nombre o categoría..."
                aria-label="Buscar producto para ordenar"
              />
              {searchQuery && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    onClick={() => setSearchQuery('')}
                    aria-label="Limpiar búsqueda"
                    title="Limpiar búsqueda"
                  >
                    <X />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>

            {filteredItems.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No se encontraron productos que coincidan con la búsqueda.
              </p>
            ) : (
              <div className="max-h-96 overflow-y-auto rounded-md border">
                <ul className="divide-y">
                  {filteredItems.map(({ product, index }) => (
                    <li
                      key={product.id}
                      className="flex items-center gap-3 px-3 py-2 text-sm"
                    >
                      <PositionInput
                        position={index + 1}
                        maxPosition={items.length}
                        productLabel={product.name}
                        onMoveTo={(targetIndex) => moveTo(index, targetIndex)}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-medium">
                            {product.code ?? product.name}
                          </span>
                          {product.code && product.name !== product.code && (
                            <span className="truncate text-muted-foreground">{product.name}</span>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">{product.categoryName}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={index === 0}
                          onClick={() => move(index, -1)}
                          title="Subir"
                          aria-label="Subir"
                        >
                          <ArrowUp />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={index === items.length - 1}
                          onClick={() => move(index, 1)}
                          title="Bajar"
                          aria-label="Bajar"
                        >
                          <ArrowDown />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <DialogFooter className="items-center sm:justify-between">
          <div>
            {hasUnsavedChanges && (
              <Badge variant="outline">Cambios sin guardar</Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving || items.length === 0}>
              {saving ? 'Guardando...' : 'Guardar orden'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

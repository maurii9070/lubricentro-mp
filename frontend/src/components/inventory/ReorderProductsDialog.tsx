import { useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { reorderProducts } from '@/api/productApi';
import { isShelfOrderedCategory } from '@/constants/categories';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp } from 'lucide-react';

import type { ProductResponse } from '@/types/product';

interface ReorderProductsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: ProductResponse[];
  onSaved: () => Promise<void>;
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
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setItems(shelfProducts);
  }, [open, shelfProducts]);

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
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
          <div className="max-h-96 overflow-y-auto rounded-md border">
            <ul className="divide-y">
              {items.map((product, index) => (
                <li
                  key={product.id}
                  className="flex items-center gap-3 px-3 py-2 text-sm"
                >
                  <span className="w-10 shrink-0 text-right font-mono text-xs text-muted-foreground">
                    #{index + 1}
                  </span>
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

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving || items.length === 0}>
            {saving ? 'Guardando...' : 'Guardar orden'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

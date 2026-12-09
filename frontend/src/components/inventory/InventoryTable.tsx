import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import {
  ArrowRightLeft,
  History,
  Pencil,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';

import { isLooseOilCategory } from '@/constants/categories';

import type { ProductResponse } from '@/types/product';

interface InventoryTableProps {
  products: ProductResponse[];
  onPurchase: (product: ProductResponse) => void;
  onTransfer: (product: ProductResponse) => void;
  onAdjust: (product: ProductResponse) => void;
  onEdit: (product: ProductResponse) => void;
  onHistory: (product: ProductResponse) => void;
}

import { currencyFormatter } from '@/lib/currency';

function stockStatus(total: number, minStock: number): 'empty' | 'low' | 'ok' {
  if (total === 0) return 'empty';
  if (total <= minStock) return 'low';
  return 'ok';
}

function stockColor(status: 'empty' | 'low' | 'ok'): string {
  if (status === 'empty') return 'text-destructive';
  if (status === 'low') return 'text-amber-600';
  return 'text-foreground';
}

export function InventoryTable({
  products,
  onPurchase,
  onTransfer,
  onAdjust,
  onEdit,
  onHistory,
}: InventoryTableProps) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Código</TableHead>
            <TableHead>Producto / Marca</TableHead>
            <TableHead>Categoría</TableHead>
            <TableHead className="text-right">Mostrador</TableHead>
            <TableHead className="text-right">Depósito</TableHead>
            <TableHead className="text-right">Precios</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                Sin productos para mostrar.
              </TableCell>
            </TableRow>
          ) : (
            products.map((product) => {
              const isLooseOil = isLooseOilCategory(product.categoryName);
              const total = product.localStock + product.warehouseStock;
              const status = !product.tracksStock || isLooseOil ? 'ok' : stockStatus(total, product.minStock);
              const color = !product.tracksStock ? 'text-muted-foreground' : stockColor(status);
              return (
                <TableRow key={product.id}>
                  <TableCell>
                    {product.code ? (
                      <Badge variant="outline" className="font-mono text-xs">
                        {product.code}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{product.name}</span>
                      {product.brand && (
                        <span className="text-xs text-muted-foreground">{product.brand}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {product.categoryName}
                  </TableCell>
                  <TableCell className={cn('text-right tabular-nums', color)}>
                    {product.tracksStock ? product.localStock : '—'}
                  </TableCell>
                  <TableCell className={cn('text-right tabular-nums', color)}>
                    {product.tracksStock ? product.warehouseStock : '—'}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {isLooseOil ? (
                      <div className="flex flex-col">
                        <span>Particular: {currencyFormatter.format(product.listPrice)}</span>
                        <span className="text-xs text-muted-foreground">
                          Service:{' '}
                          {product.servicePrice != null
                            ? currencyFormatter.format(product.servicePrice)
                            : '—'}
                        </span>
                      </div>
                    ) : (
                      currencyFormatter.format(product.listPrice)
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Ingreso de compra"
                              disabled={!product.tracksStock}
                              onClick={() => onPurchase(product)}
                            >
                              <Plus />
                            </Button>
                          }
                        />
                        <TooltipContent>Ingreso de compra</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Trasladar entre mostrador y depósito"
                              disabled={!product.tracksStock || (product.localStock <= 0 && product.warehouseStock <= 0)}
                              onClick={() => onTransfer(product)}
                            >
                              <ArrowRightLeft />
                            </Button>
                          }
                        />
                        <TooltipContent>Trasladar entre mostrador y depósito</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Ajuste manual"
                              disabled={!product.tracksStock}
                              onClick={() => onAdjust(product)}
                            >
                              <SlidersHorizontal />
                            </Button>
                          }
                        />
                        <TooltipContent>Ajuste manual</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Editar producto"
                              onClick={() => onEdit(product)}
                            >
                              <Pencil />
                            </Button>
                          }
                        />
                        <TooltipContent>Editar producto</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Historial de movimientos"
                              onClick={() => onHistory(product)}
                            >
                              <History />
                            </Button>
                          }
                        />
                        <TooltipContent>Historial de movimientos</TooltipContent>
                      </Tooltip>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}

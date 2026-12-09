import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { CurrencyInput } from '@/components/ui/currency-input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

import { searchProducts } from '@/api/productApi';
import { isLooseOilCategory } from '@/constants/categories';
import { formatCurrency } from '@/lib/currency';
import { toast } from 'sonner';

import type { ProductResponse } from '@/types/product';

interface ProductSearchBoxProps {
  openDrumsByProduct: Map<number, number>;
  onAddProduct: (product: ProductResponse) => void;
  onAddManualItem: (description: string, unitPrice: number) => void;
}

export function ProductSearchBox({
  openDrumsByProduct,
  onAddProduct,
  onAddManualItem,
}: ProductSearchBoxProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedTerm, setDebouncedTerm] = useState('');
  const [results, setResults] = useState<ProductResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [manualOpen, setManualOpen] = useState(false);
  const [manualDescription, setManualDescription] = useState('');
  const [manualPrice, setManualPrice] = useState(0);
  const [manualSubmitted, setManualSubmitted] = useState(false);

  useEffect(() => {
    const handle = window.setTimeout(() => setDebouncedTerm(searchTerm), 250);
    return () => window.clearTimeout(handle);
  }, [searchTerm]);

  useEffect(() => {
    let active = true;
    async function load() {
      if (debouncedTerm.trim().length < 2) {
        setResults([]);
        setSearchError(null);
        return;
      }
      setLoading(true);
      setSearchError(null);
      try {
        const data = await searchProducts(debouncedTerm);
        if (active) {
          setResults(data);
        }
      } catch (error) {
        if (active) {
          const message =
            error instanceof Error ? error.message : 'No se pudieron buscar productos.';
          setResults([]);
          setSearchError(message);
          toast.error(message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [debouncedTerm]);

  function handleAddProduct(product: ProductResponse) {
    onAddProduct(product);
    setOpen(false);
    setSearchTerm('');
    setResults([]);
  }

  const manualDescInvalid = manualSubmitted && !manualDescription.trim();
  const manualPriceInvalid = manualSubmitted && manualPrice <= 0;

  function handleManualOpenChange(nextOpen: boolean) {
    setManualOpen(nextOpen);
    if (!nextOpen) {
      setManualSubmitted(false);
    }
  }

  function handleManualSubmit(event: React.FormEvent) {
    event.preventDefault();
    setManualSubmitted(true);
    if (!manualDescription.trim() || manualPrice <= 0) {
      return;
    }
    onAddManualItem(manualDescription.trim(), manualPrice);
    setManualDescription('');
    setManualPrice(0);
    setManualSubmitted(false);
    setManualOpen(false);
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'F2') {
        event.preventDefault();
        setOpen(true);
        return;
      }

      if (event.key === '/') {
        const target = event.target as HTMLElement | null;
        const tagName = target?.tagName;
        if (
          tagName === 'INPUT' ||
          tagName === 'TEXTAREA' ||
          tagName === 'SELECT' ||
          target?.isContentEditable
        ) {
          return;
        }
        event.preventDefault();
        setOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <Button variant="outline" className="flex-1 justify-start text-muted-foreground">
                Buscar producto por código, nombre o marca... (F2 o /)
              </Button>
            }
          />
          <PopoverContent className="w-96 max-w-full p-0" align="start">
            <Command shouldFilter={false}>
              <CommandInput
                placeholder="Escribí al menos 2 caracteres..."
                value={searchTerm}
                onValueChange={setSearchTerm}
              />
              <CommandList>
                {!loading && searchTerm.trim().length < 2 && (
                  <div className="py-6 text-center text-sm text-muted-foreground">
                    Escribí al menos 2 caracteres para buscar.
                  </div>
                )}
                {loading && (
                  <div className="py-6 text-center text-sm text-muted-foreground">
                    Buscando...
                  </div>
                )}
                {!loading && searchError && (
                  <div className="py-6 text-center text-sm text-destructive">
                    {searchError}
                  </div>
                )}
                {!loading &&
                  !searchError &&
                  debouncedTerm.trim().length >= 2 &&
                  results.length === 0 && <CommandEmpty>Sin resultados.</CommandEmpty>}
                {!loading && !searchError && results.length > 0 && (
                  <CommandGroup heading="Productos">
                    {results.map((product) => {
                      const isDrumOil = isLooseOilCategory(product.categoryName);
                      const drumRemaining = isDrumOil
                        ? (openDrumsByProduct.get(product.id) ?? 0)
                        : null;
                      const hasDrum = isDrumOil ? openDrumsByProduct.has(product.id) : true;
                      return (
                        <CommandItem
                          key={product.id}
                          value={String(product.id)}
                          disabled={isDrumOil && !hasDrum}
                          onSelect={() => {
                            if (isDrumOil && !hasDrum) {
                              return;
                            }
                            handleAddProduct(product);
                          }}
                          className="flex items-center gap-2 [&_[data-slot=command-item-indicator]]:hidden"
                        >
                          <div className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate text-sm font-medium">
                              {product.code ? `${product.code} — ${product.name}` : product.name}
                            </span>
                            <span className="truncate text-xs text-muted-foreground">
                              {product.brand} · Particular {formatCurrency(product.listPrice)}
                              {isDrumOil && (
                                <>
                                  {' · Service '}
                                  {product.servicePrice != null
                                    ? formatCurrency(product.servicePrice)
                                    : 'sin definir'}
                                </>
                              )}
                            </span>
                          </div>
                          <div className="shrink-0 text-right text-xs">
                            {isDrumOil ? (
                              hasDrum ? (
                                <span className="text-primary">
                                  {drumRemaining} L disponibles
                                </span>
                              ) : (
                                <span className="font-medium text-destructive">
                                  Sin tambor abierto
                                </span>
                              )
                            ) : (
                              <span
                                className={
                                  product.tracksStock && product.localStock === 0
                                    ? 'font-medium text-destructive'
                                    : 'text-muted-foreground'
                                }
                              >
                                Local: {product.localStock} · Depósito: {product.warehouseStock}
                              </span>
                            )}
                          </div>
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                )}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        <Button type="button" onClick={() => setManualOpen(true)}>
          <Plus data-icon="inline-start" />
          Ítem Libre / Manual
        </Button>
      </div>

      <Dialog open={manualOpen} onOpenChange={handleManualOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ítem libre / manual</DialogTitle>
            <DialogDescription>
              Cargá un servicio o repuesto eventual sin código de catálogo.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleManualSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="manual-description">Descripción *</Label>
              <Input
                id="manual-description"
                value={manualDescription}
                onChange={(event) => setManualDescription(event.target.value)}
                placeholder="Ej. Mano de obra, lavado"
                aria-invalid={manualDescInvalid}
              />
              {manualDescInvalid && (
                <p className="text-xs text-destructive">Ingresá una descripción.</p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="manual-price">Precio unitario (ARS) *</Label>
              <CurrencyInput
                id="manual-price"
                value={manualPrice}
                onChange={setManualPrice}
                ariaLabel="Precio unitario en pesos"
                placeholder="0,00"
              />
              {manualPriceInvalid && (
                <p className="text-xs text-destructive">
                  El precio unitario debe ser mayor a $ 0.
                </p>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => handleManualOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit">Agregar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { CurrencyInput } from '@/components/ui/currency-input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Field,
  FieldContent,
  FieldDescription,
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
import { Switch } from '@/components/ui/switch';

import { createProduct, updateProduct } from '@/api/productApi';
import { isLooseOilCategory } from '@/constants/categories';
import { toast } from 'sonner';

import type { CategoryResponse, ProductRequest, ProductResponse } from '@/types/product';

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductResponse | null;
  categories: CategoryResponse[];
  onSaved: (product: ProductResponse) => void;
}

export function ProductFormDialog({
  open,
  onOpenChange,
  product,
  categories,
  onSaved,
}: ProductFormDialogProps) {
  const isEdit = product !== null;

  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id ?? 0);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [tracksStock, setTracksStock] = useState(true);
  const [minStock, setMinStock] = useState(0);
  const [listPrice, setListPrice] = useState(0);
  const [servicePrice, setServicePrice] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const selectedCategory = categories.find((category) => category.id === categoryId);
  const isDrumCategory = isLooseOilCategory(selectedCategory?.name);

  useEffect(() => {
    if (!open) return;
    if (product) {
      setCategoryId(product.categoryId);
      setCode(product.code ?? '');
      setName(product.name);
      setBrand(product.brand ?? '');
      setTracksStock(product.tracksStock);
      setMinStock(product.minStock);
      setListPrice(product.listPrice);
      setServicePrice(product.servicePrice ?? 0);
    } else {
      setCategoryId(categories[0]?.id ?? 0);
      setCode('');
      setName('');
      setBrand('');
      setTracksStock(true);
      setMinStock(0);
      setListPrice(0);
      setServicePrice(0);
    }
  }, [open, product, categories]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      toast.error('El nombre del producto es obligatorio.');
      return;
    }
    if (!categoryId) {
      toast.error('La categoría es obligatoria.');
      return;
    }
    const price = Number(listPrice);
    if (Number.isNaN(price) || price < 0) {
      toast.error(
        isDrumCategory
          ? 'El precio particular no puede ser negativo.'
          : 'El precio de lista no puede ser negativo.'
      );
      return;
    }
    let servicePriceValue: number | null = null;
    if (isDrumCategory && servicePrice > 0) {
      servicePriceValue = servicePrice;
    }
    setSubmitting(true);
    try {
      const request: ProductRequest = {
        categoryId,
        code: code.trim() ? code.trim() : null,
        name: name.trim(),
        brand: brand.trim() ? brand.trim() : null,
        tracksStock,
        minStock: Number(minStock) || 0,
        listPrice: price,
        servicePrice: servicePriceValue,
      };
      const saved = isEdit
        ? await updateProduct(product!.id, request)
        : await createProduct(request);
      toast.success(isEdit ? 'Producto actualizado correctamente.' : 'Producto creado correctamente.');
      onSaved(saved);
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el producto.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Editar producto' : 'Nuevo producto'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Actualizá los datos del producto. El stock se gestiona desde las acciones de la tabla.'
              : 'Cargá un producto nuevo al catálogo.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel>Categoría *</FieldLabel>
              <Select
                value={String(categoryId)}
                onValueChange={(value) => setCategoryId(Number(value))}
                items={categories.map((category) => ({ value: String(category.id), label: category.name }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Seleccioná una categoría" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={String(category.id)}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="product-code">Código</FieldLabel>
                <Input
                  id="product-code"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="Ej. FAP9013"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="product-brand">Marca</FieldLabel>
                <Input
                  id="product-brand"
                  value={brand}
                  onChange={(event) => setBrand(event.target.value)}
                  placeholder="Ej. WEGA"
                />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="product-name">Nombre *</FieldLabel>
              <Input
                id="product-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Nombre del producto"
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="product-min-stock">Stock mínimo</FieldLabel>
                <Input
                  id="product-min-stock"
                  type="number"
                  min={0}
                  value={minStock}
                  onChange={(event) => setMinStock(Number(event.target.value))}
                />
                <FieldDescription>
                  Si el total entre mostrador y depósito es igual o menor a este número, aparece en alertas de stock bajo.
                </FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="product-price">
                  {isDrumCategory ? 'Precio particular *' : 'Precio de lista *'}
                </FieldLabel>
                <CurrencyInput
                  id="product-price"
                  value={listPrice}
                  onChange={setListPrice}
                  disabled={submitting}
                />
              </Field>
            </div>

            {isDrumCategory && (
              <Field>
                <FieldLabel htmlFor="product-service-price">Precio service</FieldLabel>
                <CurrencyInput
                  id="product-service-price"
                  value={servicePrice}
                  onChange={setServicePrice}
                  disabled={submitting}
                />
                <FieldDescription>
                  Opcional. Si queda en $ 0,00, en Service se usa el precio particular.
                </FieldDescription>
              </Field>
            )}

            <Field orientation="horizontal" className="justify-between rounded-md border p-3">
              <FieldContent>
                <FieldLabel htmlFor="product-tracks-stock">Controla stock</FieldLabel>
                <FieldDescription>
                  Desactivá para productos o servicios sin inventario.
                </FieldDescription>
              </FieldContent>
              <Switch
                id="product-tracks-stock"
                checked={tracksStock}
                onCheckedChange={setTracksStock}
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
              {submitting ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear producto'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

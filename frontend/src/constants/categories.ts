import type { SaleUnit } from '@/types/common';

/**
 * Categoría de aceites que se venden sueltos por litro (tambores y bidones).
 * Se centraliza acá para poder renombrarla en un solo lugar.
 */
export const LOOSE_OIL_CATEGORY_NAME = 'Aceite Tambor';
export const PACKAGED_OIL_CATEGORY_NAME = 'Aceite Envasado';

export type OilPresentation = 'DRUM' | 'PACKAGED';

export const FILTER_CATEGORY_NAMES = [
  'Filtro de Aire',
  'Filtro de Aceite',
  'Filtro de Combustible',
  'Filtro de Habitáculo',
] as const;

export function isLooseOilCategory(categoryName: string | null | undefined): boolean {
  return categoryName === LOOSE_OIL_CATEGORY_NAME;
}

export function isPackagedOilCategory(categoryName: string | null | undefined): boolean {
  return categoryName === PACKAGED_OIL_CATEGORY_NAME;
}

export function isFilterCategory(categoryName: string | null | undefined): boolean {
  return (
    categoryName != null &&
    (FILTER_CATEGORY_NAMES as readonly string[]).includes(categoryName)
  );
}

export function getOilPresentation(
  categoryName: string | null | undefined,
  unit?: SaleUnit
): OilPresentation | null {
  if (isLooseOilCategory(categoryName) || (categoryName == null && unit === 'LITER')) {
    return 'DRUM';
  }
  if (isPackagedOilCategory(categoryName)) {
    return 'PACKAGED';
  }
  return null;
}

/**
 * Categorías que siguen el orden físico de la primera hoja del Excel
 * (filtros, lámparas y kits). El resto se ordena alfabéticamente.
 */
export const SHELF_ORDERED_CATEGORY_NAMES = [
  'Filtro de Aire',
  'Filtro de Aceite',
  'Filtro de Combustible',
  'Filtro de Habitáculo',
  'Lámparas',
  'Kits de Filtros',
] as const;

export function isShelfOrderedCategory(categoryName: string | null | undefined): boolean {
  return (
    categoryName != null &&
    (SHELF_ORDERED_CATEGORY_NAMES as readonly string[]).includes(categoryName)
  );
}

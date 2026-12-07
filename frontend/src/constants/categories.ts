/**
 * Categoría de aceites que se venden sueltos por litro (tambores y bidones).
 * Se centraliza acá para poder renombrarla en un solo lugar.
 */
export const LOOSE_OIL_CATEGORY_NAME = 'Aceite Tambor';

export function isLooseOilCategory(categoryName: string | null | undefined): boolean {
  return categoryName === LOOSE_OIL_CATEGORY_NAME;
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

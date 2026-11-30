/**
 * Categoría de aceites que se venden sueltos por litro (tambores y bidones).
 * Se centraliza acá para poder renombrarla en un solo lugar.
 */
export const LOOSE_OIL_CATEGORY_NAME = 'Aceite Tambor';

export function isLooseOilCategory(categoryName: string | null | undefined): boolean {
  return categoryName === LOOSE_OIL_CATEGORY_NAME;
}

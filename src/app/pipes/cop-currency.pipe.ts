import { Pipe, PipeTransform } from '@angular/core';

/**
 * Formatea un número como pesos colombianos (COP).
 *
 * Usa `Intl.NumberFormat` con locale `es-CO`, por lo que el resultado es
 * independiente del locale configurado en Angular: `45000` → `$ 45.000 COP`.
 * Se añade el código ISO de la moneda para que el importe no sea ambiguo.
 * Los precios del catálogo se manejan en pesos enteros, sin centavos.
 */
@Pipe({ name: 'copCurrency' })
export class CopCurrency implements PipeTransform {
  private static readonly formatter = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  });

  transform(value: number | null | undefined): string {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return '';
    }
    return `${CopCurrency.formatter.format(value)} COP`;
  }
}

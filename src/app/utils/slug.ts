/**
 * Utilidades compartidas para generar identificadores y slugs estables.
 *
 * Los slugs de los cafés se derivan de `farm + variety` (la clave de la
 * variedad) si no se indica uno manualmente. Los IDs de cafés y recetas también
 * se derivan si faltan.
 */

export interface CoffeeSlugInput {
  slug?: string;
  farm?: string;
  variety?: string;
}

/** Convierte texto libre en un slug: minúsculas, sin acentos y con guiones. */
export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Slug de un café: el manual si existe, o `farm + variety`. */
export function coffeeSlug(coffee: CoffeeSlugInput): string {
  const manual = coffee.slug?.trim();
  if (manual) {
    return manual;
  }
  return slugify(`${coffee.farm ?? ''} ${coffee.variety ?? ''}`);
}

/** Añade un sufijo numérico si el id ya está en uso. */
export function uniqueId(base: string, used: Set<string>): string {
  let id = base || 'item';
  let counter = 2;

  while (used.has(id)) {
    id = `${base}-${counter}`;
    counter += 1;
  }

  used.add(id);
  return id;
}

/**
 * Modelos de dominio para la arquitectura de datos local de TheCoffeeTaster.
 *
 * - JSON: datos estructurados y filtrables (cafés + recetas + manifiesto de posts).
 * - Markdown: artículos narrativos del blog en public/posts/.
 *
 * Los cafés se describen en varias dimensiones independientes, siguiendo lo
 * que suele mezclarse bajo la palabra «tipo» en una etiqueta:
 *
 * - `species`: especie botánica (Arábica, Robusta…).
 * - `variety`: variedad/genética de la planta (Castillo, Caturra, Geisha…).
 * - `originType`: café de un solo origen o mezcla (Single Origin, Blend).
 * - `process`: proceso (Lavado, Natural…).
 * - `roastLevel`: nivel de tueste (Claro, Medio, Oscuro…).
 *
 * Especies, variedades, tipos de origen, métodos, procesos y niveles de tueste
 * viven en `src/app/data/taxonomy.json`. Los tipos TypeScript y las etiquetas se
 * derivan de ese único archivo: para agregar o renombrar una opción solo hay que
 * editar la taxonomía.
 */

import taxonomy from '../data/taxonomy.json';

export type CoffeeSpecies = keyof typeof taxonomy.species;
export type CoffeeVariety = keyof typeof taxonomy.varieties;
export type OriginType = keyof typeof taxonomy.originTypes;
export type BrewMethod = keyof typeof taxonomy.methods;
export type CoffeeProcess = keyof typeof taxonomy.processes;
export type RoastLevel = keyof typeof taxonomy.roastLevels;

export const COFFEE_SPECIES = Object.keys(taxonomy.species) as CoffeeSpecies[];
export const COFFEE_VARIETIES = Object.keys(taxonomy.varieties) as CoffeeVariety[];
export const ORIGIN_TYPES = Object.keys(taxonomy.originTypes) as OriginType[];
export const BREW_METHODS = Object.keys(taxonomy.methods) as BrewMethod[];
export const COFFEE_PROCESSES = Object.keys(taxonomy.processes) as CoffeeProcess[];
export const ROAST_LEVELS = Object.keys(taxonomy.roastLevels) as RoastLevel[];

export const SPECIES_LABELS: Record<CoffeeSpecies, string> = Object.fromEntries(
  Object.entries(taxonomy.species).map(([key, value]) => [key, value.label]),
) as Record<CoffeeSpecies, string>;

export const VARIETY_LABELS: Record<CoffeeVariety, string> = Object.fromEntries(
  Object.entries(taxonomy.varieties).map(([key, value]) => [key, value.label]),
) as Record<CoffeeVariety, string>;

export const ORIGIN_TYPE_LABELS: Record<OriginType, string> = Object.fromEntries(
  Object.entries(taxonomy.originTypes).map(([key, value]) => [key, value.label]),
) as Record<OriginType, string>;

export const BREW_METHOD_LABELS: Record<BrewMethod, string> = Object.fromEntries(
  Object.entries(taxonomy.methods).map(([key, value]) => [key, value.label]),
) as Record<BrewMethod, string>;

export const PROCESS_LABELS: Record<CoffeeProcess, string> = Object.fromEntries(
  Object.entries(taxonomy.processes).map(([key, value]) => [key, value.label]),
) as Record<CoffeeProcess, string>;

export const ROAST_LEVEL_LABELS: Record<RoastLevel, string> = Object.fromEntries(
  Object.entries(taxonomy.roastLevels).map(([key, value]) => [key, value.label]),
) as Record<RoastLevel, string>;

export interface CoffeeOrigin {
  country: string;
  region: string;
  farm: string;
  altitudeMasl: number;
  coordinates?: { lat: number; lng: number };
}

export interface BrewWater {
  type: 'embotellada' | 'de-tanque' | 'filtrada' | 'destilada-mineralizada';
  ppm?: number;
  ph?: number;
}

export interface CoffeeRecipe {
  /** Opcional: si falta, se genera con coffeeSlug + nombre. */
  id?: string;
  /** Slug del café al que pertenece esta receta (relación 1 receta → 1 café). */
  coffeeSlug: string;
  name: string;
  method: BrewMethod;
  doseGr: number;
  yieldGr: number;
  ratio: string; // ej. "1:15"
  waterTempC: number;
  grindSize: string;
  brewTimeSec: number;
  water?: BrewWater;
  filter?: string;
  steps: string[];
  tips?: string[];
}

export interface Coffee {
  /** Opcional: si falta, se genera como `coffee-<slug>`. */
  id?: string;
  /** Opcional: si falta, se genera desde `farm + variety`. */
  slug?: string;
  /** Opcional: si falta, la UI usa `${farm} — <etiqueta de variedad>`. */
  name?: string;
  farm: string;
  origin: CoffeeOrigin;
  /** Genética de la planta: Castillo, Caturra, Borbón Rosado, Geisha… */
  variety: CoffeeVariety;
  /** Especie botánica: Arábica, Robusta, Libérica… */
  species: CoffeeSpecies;
  /** Un solo origen o mezcla: Single Origin, Blend… */
  originType: OriginType;
  process: CoffeeProcess;
  roastDate: string; // ISO YYYY-MM-DD
  roastLevel: RoastLevel;
  tastingNotes: string[];
  score?: number;
  priceCop?: number;
  packageSizeGr?: number;
  image?: string;
}

export interface CoffeesDb {
  version: string;
  updatedAt: string; // ISO
  coffees: Coffee[];
}

export interface RecipesDb {
  version: string;
  updatedAt: string; // ISO
  recipes: CoffeeRecipe[];
}

/** Café ya normalizado: id y slug siempre presentes. */
export type ResolvedCoffee = Coffee & { id: string; slug: string };

/** Receta ya normalizada: id siempre presente. */
export type ResolvedRecipe = CoffeeRecipe & { id: string };

export interface PostMeta {
  slug: string;
  title: string;
  date: string; // YYYY-MM-DD
  summary: string;
  tags: string[];
  readTime: string;
  relatedCoffeeSlugs: string[]; // uno o varios slugs de src/app/data/coffees.json
  coverImage?: string;
  featured?: boolean;
}

export interface PostsDb {
  version: string;
  posts: PostMeta[];
}

export interface FilterCriteria {
  species?: CoffeeSpecies;
  variety?: CoffeeVariety;
  method?: BrewMethod;
  process?: CoffeeProcess;
  query?: string;
}

export interface BrewMetrics {
  doseGr: number;
  yieldGr: number;
  ratio: string;
  /** gramos de agua por gramo de café (yieldGr / doseGr) */
  waterPerCoffee: number;
}

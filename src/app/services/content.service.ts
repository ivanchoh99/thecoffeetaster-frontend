import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, PLATFORM_ID, SecurityContext, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { firstValueFrom } from 'rxjs';
import { marked } from 'marked';

import {
  BREW_METHOD_LABELS,
  BREW_METHODS,
  BrewMethod,
  BrewMetrics,
  Coffee,
  COFFEE_PROCESSES,
  CoffeeProcess,
  CoffeeRecipe,
  COFFEE_SPECIES,
  CoffeeSpecies,
  COFFEE_VARIETIES,
  CoffeeVariety,
  CoffeesDb,
  FilterCriteria,
  ORIGIN_TYPE_LABELS,
  ORIGIN_TYPES,
  OriginType,
  PostMeta,
  PostsDb,
  PROCESS_LABELS,
  RecipesDb,
  ResolvedCoffee,
  ResolvedRecipe,
  ROAST_LEVEL_LABELS,
  ROAST_LEVELS,
  RoastLevel,
  SPECIES_LABELS,
  VARIETY_LABELS,
} from '../models/coffee-content.model';
import { coffeeSlug, slugify, uniqueId } from '../utils/slug';
import coffeesRaw from '../data/coffees.json';
import postsRaw from '../data/posts.json';
import recipesRaw from '../data/recipes.json';

const coffeesDb = coffeesRaw as CoffeesDb;
const postsDb = postsRaw as PostsDb;
const recipesDb = recipesRaw as RecipesDb;

/** Normaliza texto para búsquedas sin distinguir mayúsculas ni acentos. */
function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim();
}

/** Completa id y slug de los cafés cuando no vienen en el JSON. */
function resolveCoffees(raw: Coffee[]): ResolvedCoffee[] {
  return raw.map((coffee) => {
    const slug = coffeeSlug(coffee);
    return {
      ...coffee,
      slug,
      id: coffee.id?.trim() || `coffee-${slug}`,
    };
  });
}

/** Completa el id de las recetas cuando no viene en el JSON. */
function resolveRecipes(raw: CoffeeRecipe[]): ResolvedRecipe[] {
  const used = new Set<string>();
  return raw.map((recipe) => {
    const base = recipe.id?.trim() || `recipe-${recipe.coffeeSlug}-${slugify(recipe.name)}`;
    return {
      ...recipe,
      id: uniqueId(base, used),
    };
  });
}

const resolvedCoffees = resolveCoffees(coffeesDb.coffees);
const resolvedRecipes = resolveRecipes(recipesDb.recipes);

/**
 * ContentService — arquitectura de datos local (JSON + Markdown) sin backend.
 *
 * - Los JSON de cafés, recetas y posts se importan en tiempo de compilación:
 *   cero peticiones HTTP para metadatos y compatibilidad total con SSG.
 * - Las señales computadas exponen filtros por método, proceso y texto.
 * - El Markdown de cada artículo se carga bajo demanda con HttpClient en el
 *   navegador. Durante la prerenderización (servidor) se usa un mapa de
 *   cuerpos generado en build, de modo que el HTML estático ya incluye el
 *   artículo completo sin depender de un servidor en producción.
 */
@Injectable({ providedIn: 'root' })
export class ContentService {
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly platformId = inject(PLATFORM_ID);

  /* ------------------------------------------------------------------ */
  /*  Datos estáticos                                                   */
  /* ------------------------------------------------------------------ */
  readonly coffees = signal<ResolvedCoffee[]>(resolvedCoffees);
  readonly recipes = signal<ResolvedRecipe[]>(resolvedRecipes);
  readonly posts = signal<PostMeta[]>(postsDb.posts);

  /* Estado de filtros reutilizable por cualquier pantalla. */
  readonly speciesFilter = signal<CoffeeSpecies | null>(null);
  readonly varietyFilter = signal<CoffeeVariety | null>(null);
  readonly methodFilter = signal<BrewMethod | null>(null);
  readonly processFilter = signal<CoffeeProcess | null>(null);
  readonly queryFilter = signal('');

  /* Índices reactivos por slug (búsqueda O(1)). */
  private readonly coffeesBySlug = computed(
    () => new Map(this.coffees().map((coffee) => [coffee.slug, coffee])),
  );
  private readonly postsBySlug = computed(
    () => new Map(this.posts().map((post) => [post.slug, post])),
  );

  /** Recetas agrupadas por `coffeeSlug` (relación 1 receta → 1 café). */
  private readonly recipesByCoffeeSlug = computed(() => {
    const map = new Map<string, ResolvedRecipe[]>();
    for (const recipe of this.recipes()) {
      const list = map.get(recipe.coffeeSlug) ?? [];
      list.push(recipe);
      map.set(recipe.coffeeSlug, list);
    }
    return map;
  });

  /*
   * Catálogos de filtros: salen de taxonomy.json, no de los datos.
   * Así las opciones existen aunque todavía no haya cafés de ese tipo y el
   * orden se controla editando un único archivo.
   */
  readonly coffeeSpecies = computed<CoffeeSpecies[]>(() => COFFEE_SPECIES);
  readonly coffeeVarieties = computed<CoffeeVariety[]>(() => COFFEE_VARIETIES);
  readonly originTypes = computed<OriginType[]>(() => ORIGIN_TYPES);
  readonly brewMethods = computed<BrewMethod[]>(() => BREW_METHODS);
  readonly processes = computed<CoffeeProcess[]>(() => COFFEE_PROCESSES);
  readonly roastLevels = computed<RoastLevel[]>(() => ROAST_LEVELS);

  /* Listado de cafés filtrado por el estado actual. */
  readonly filteredCoffees = computed(() =>
    this.applyFilters({
      species: this.speciesFilter() ?? undefined,
      variety: this.varietyFilter() ?? undefined,
      method: this.methodFilter() ?? undefined,
      process: this.processFilter() ?? undefined,
      query: this.queryFilter(),
    }),
  );

  /* Artículos ordenados del más reciente al más antiguo. */
  readonly sortedPosts = computed(() =>
    [...this.posts()].sort((a, b) => b.date.localeCompare(a.date)),
  );

  /* ------------------------------------------------------------------ */
  /*  Etiquetas legibles                                                */
  /* ------------------------------------------------------------------ */
  /** Nombre visible: `name` si existe, o `farm — <variedad>`. */
  coffeeName(coffee: Coffee): string {
    return coffee.name?.trim() || `${coffee.farm} — ${this.varietyLabel(coffee.variety)}`;
  }

  speciesLabel(species: CoffeeSpecies): string {
    return SPECIES_LABELS[species] ?? species;
  }

  varietyLabel(variety: CoffeeVariety): string {
    return VARIETY_LABELS[variety] ?? variety;
  }

  originTypeLabel(originType: OriginType): string {
    return ORIGIN_TYPE_LABELS[originType] ?? originType;
  }

  methodLabel(method: BrewMethod): string {
    return BREW_METHOD_LABELS[method] ?? method;
  }

  processLabel(process: CoffeeProcess): string {
    return PROCESS_LABELS[process] ?? process;
  }

  roastLevelLabel(level: RoastLevel): string {
    return ROAST_LEVEL_LABELS[level] ?? level;
  }

  /* ------------------------------------------------------------------ */
  /*  Filtros                                                           */
  /* ------------------------------------------------------------------ */

  /** Aplica los criterios sobre el catálogo y devuelve una lista nueva. */
  applyFilters(criteria: FilterCriteria): ResolvedCoffee[] {
    let result = this.coffees();

    if (criteria.species) {
      result = result.filter((coffee) => coffee.species === criteria.species);
    }

    if (criteria.variety) {
      result = result.filter((coffee) => coffee.variety === criteria.variety);
    }

    if (criteria.method) {
      result = result.filter((coffee) =>
        this.getRecipesForCoffee(coffee.slug).some(
          (recipe) => recipe.method === criteria.method,
        ),
      );
    }

    if (criteria.process) {
      result = result.filter((coffee) => coffee.process === criteria.process);
    }

    const query = normalize(criteria.query ?? '');
    if (query) {
      result = result.filter((coffee) => {
        const haystack = normalize(
          [
            this.coffeeName(coffee),
            coffee.farm,
            this.varietyLabel(coffee.variety),
            this.speciesLabel(coffee.species),
            this.originTypeLabel(coffee.originType),
            this.processLabel(coffee.process),
            coffee.origin.region,
            coffee.origin.country,
            ...coffee.tastingNotes,
          ].join(' '),
        );
        return haystack.includes(query);
      });
    }

    return result;
  }

  /** Versión reactiva de {@link applyFilters} para criterios fijos. */
  filterCoffees(criteria: FilterCriteria) {
    return computed(() => this.applyFilters(criteria));
  }

  resetFilters(): void {
    this.speciesFilter.set(null);
    this.varietyFilter.set(null);
    this.methodFilter.set(null);
    this.processFilter.set(null);
    this.queryFilter.set('');
  }

  /* ------------------------------------------------------------------ */
  /*  Lecturas por slug                                                 */
  /* ------------------------------------------------------------------ */

  getCoffee(slug: string): ResolvedCoffee | undefined {
    return this.coffeesBySlug().get(slug);
  }

  /** Recetas de un café concreto, leídas de recipes.json. */
  getRecipesForCoffee(slug: string): ResolvedRecipe[] {
    return this.recipesByCoffeeSlug().get(slug) ?? [];
  }

  recipeCount(slug: string): number {
    return this.getRecipesForCoffee(slug).length;
  }

  getPost(slug: string): PostMeta | undefined {
    return this.postsBySlug().get(slug);
  }

  /** Cafés vinculados a un artículo mediante `relatedCoffeeSlugs`. */
  getRelatedCoffees(post: PostMeta): ResolvedCoffee[] {
    return post.relatedCoffeeSlugs
      .map((slug) => this.getCoffee(slug))
      .filter((coffee): coffee is ResolvedCoffee => coffee !== undefined);
  }

  /** Métrica de ratio café/agua de una receta. */
  brewMetrics(recipe: CoffeeRecipe): BrewMetrics {
    const waterPerCoffee = recipe.doseGr > 0 ? recipe.yieldGr / recipe.doseGr : 0;
    return {
      doseGr: recipe.doseGr,
      yieldGr: recipe.yieldGr,
      ratio: recipe.ratio,
      waterPerCoffee: Number(waterPerCoffee.toFixed(2)),
    };
  }

  /* ------------------------------------------------------------------ */
  /*  Markdown bajo demanda                                             */
  /* ------------------------------------------------------------------ */
  private readonly htmlCache = new Map<string, SafeHtml>();

  /**
   * Devuelve el HTML sanitizado de `public/posts/<slug>.md`.
   *
   * - Navegador: lo descarga bajo demanda con HttpClient y lo cachea.
   * - Prerender/SSG: usa `post-bodies.generated.ts`, generado en build a
   *   partir de los propios `.md`, para que el HTML estático contenga el
   *   artículo completo.
   */
  async getPostHtml(slug: string): Promise<SafeHtml> {
    const cached = this.htmlCache.get(slug);
    if (cached) {
      return cached;
    }

    let markdown: string;

    if (isPlatformBrowser(this.platformId)) {
      markdown = await firstValueFrom(
        this.http.get(`/posts/${slug}.md`, { responseType: 'text' }),
      );
    } else {
      const { POST_BODIES } = await import('../data/post-bodies.generated');
      markdown = POST_BODIES[slug] ?? '';
      if (!markdown) {
        throw new Error(`No existe el Markdown del artículo "${slug}".`);
      }
    }

    // El H1 del Markdown se renderiza aparte con el título del manifiesto.
    const withoutTitle = markdown.replace(/^\s*#\s+.*(?:\r?\n)+/, '');
    const parsed = await marked.parse(withoutTitle);
    const sanitized = this.sanitizer.sanitize(SecurityContext.HTML, parsed) ?? '';
    const html = this.sanitizer.bypassSecurityTrustHtml(sanitized);

    this.htmlCache.set(slug, html);
    return html;
  }

  clearMarkdownCache(): void {
    this.htmlCache.clear();
  }
}

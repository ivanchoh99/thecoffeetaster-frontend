#!/usr/bin/env node
/**
 * Valida el contenido local antes de generar el sitio.
 *
 * Estructuras:
 * - taxonomy.json: tipos de café, métodos, procesos y tuestes.
 * - coffees.json: cafés (sin recetas anidadas).
 * - recipes.json: recetas; cada una referencia un único café con `coffeeSlug`.
 * - posts.json: manifiesto del blog.
 * - public/posts/*.md: artículos.
 *
 * Uso:
 *   pnpm validate:content
 *
 * También se ejecuta automáticamente desde `generate-content.mjs`, por lo que
 * `pnpm start`, `pnpm build` y `pnpm generate:content` validan antes de generar.
 */

import { fileURLToPath } from 'node:url';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..');

const COFFEES_PATH = path.join(ROOT, 'src/app/data/coffees.json');
const RECIPES_PATH = path.join(ROOT, 'src/app/data/recipes.json');
const POSTS_PATH = path.join(ROOT, 'src/app/data/posts.json');
const TAXONOMY_PATH = path.join(ROOT, 'src/app/data/taxonomy.json');
const POSTS_DIR = path.join(ROOT, 'public/posts');

const TAXONOMY_SECTIONS = ['coffeeTypes', 'methods', 'processes', 'roastLevels'];
const WATER_TYPES = ['embotellada', 'de-tanque', 'filtrada', 'destilada-mineralizada'];
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const KEY_RE = /^[a-zA-Z][a-zA-Z0-9-]*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const RATIO_RE = /^\d+(?:\.\d+)?:\d+(?:\.\d+)?$/;

const isObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isString = (value) => typeof value === 'string' && value.trim().length > 0;
const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const isArray = Array.isArray;

/** Mantener en sync con src/app/utils/slug.ts. */
function slugify(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function getCoffeeSlug(coffee) {
  if (isString(coffee.slug)) {
    return coffee.slug.trim();
  }
  return slugify(
    [coffee.farm, coffee.variety].filter((value) => isString(value)).join(' '),
  );
}

function getCoffeeId(coffee, slug) {
  return isString(coffee.id) ? coffee.id.trim() : `coffee-${slug || 'sin-slug'}`;
}

function uniqueId(base, used) {
  let id = base || 'item';
  let counter = 2;

  while (used.has(id)) {
    id = `${base}-${counter}`;
    counter += 1;
  }

  used.add(id);
  return id;
}

function isValidDate(value) {
  if (!isString(value) || !DATE_RE.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isValidDateTime(value) {
  return isString(value) && !Number.isNaN(Date.parse(value));
}

async function readJson(file, label, errors) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch (error) {
    errors.push(`${label}: no se pudo leer o parsear (${error.message})`);
    return null;
  }
}

/* ------------------------------------------------------------------ */
/*  Taxonomía                                                         */
/* ------------------------------------------------------------------ */
function validateTaxonomy(taxonomy, errors, warnings) {
  const keys = Object.fromEntries(TAXONOMY_SECTIONS.map((section) => [section, new Set()]));

  if (!isObject(taxonomy)) {
    errors.push('taxonomy.json: la raíz debe ser un objeto');
    return keys;
  }

  for (const section of TAXONOMY_SECTIONS) {
    const entries = taxonomy[section];

    if (!isObject(entries) || Object.keys(entries).length === 0) {
      errors.push(`taxonomy.${section}: debe ser un objeto con al menos una opción`);
      continue;
    }

    const labels = new Map();

    for (const [key, entry] of Object.entries(entries)) {
      const entryPath = `taxonomy.${section}.${key}`;

      if (!KEY_RE.test(key)) {
        errors.push(
          `${entryPath}: la clave debe empezar por letra y usar solo letras, números o guiones`,
        );
      }

      if (!isObject(entry)) {
        errors.push(`${entryPath}: debe ser un objeto con "label"`);
        continue;
      }

      if (!isString(entry.label)) {
        errors.push(`${entryPath}.label: texto obligatorio`);
      } else {
        const normalizedLabel = entry.label.trim().toLowerCase();
        if (labels.has(normalizedLabel)) {
          warnings.push(
            `${entryPath}.label: la etiqueta "${entry.label}" está repetida en taxonomy.${section}`,
          );
        } else {
          labels.set(normalizedLabel, key);
        }
      }

      keys[section].add(key);
    }
  }

  return keys;
}

/* ------------------------------------------------------------------ */
/*  Cafés                                                             */
/* ------------------------------------------------------------------ */
function validateCoffees(db, taxonomyKeys, errors, warnings) {
  if (!isObject(db)) {
    errors.push('coffees.json: la raíz debe ser un objeto');
    return null;
  }

  if (!isString(db.version)) {
    errors.push('coffees.json.version: texto obligatorio');
  }
  if (!isValidDateTime(db.updatedAt)) {
    errors.push('coffees.json.updatedAt: fecha ISO inválida');
  }
  if (!isArray(db.coffees)) {
    errors.push('coffees.json.coffees: debe ser un array');
    return null;
  }

  const slugs = new Set();
  const ids = new Set();

  db.coffees.forEach((coffee, index) => {
    const coffeePath = `coffees[${index}]`;

    if (!isObject(coffee)) {
      errors.push(`${coffeePath}: debe ser un objeto`);
      return;
    }

    if (coffee.recipes !== undefined) {
      warnings.push(
        `${coffeePath}.recipes: ya no se usa; mueve las recetas a recipes.json y relaciónalas con coffeeSlug`,
      );
    }

    for (const field of ['farm', 'variety', 'type', 'process', 'roastLevel']) {
      if (!isString(coffee[field])) {
        errors.push(`${coffeePath}.${field}: texto obligatorio`);
      }
    }

    if (coffee.name !== undefined && !isString(coffee.name)) {
      errors.push(`${coffeePath}.name: texto obligatorio si existe (o elimínalo)`);
    }
    if (coffee.id !== undefined && !isString(coffee.id)) {
      errors.push(`${coffeePath}.id: texto obligatorio si existe (o elimínalo)`);
    }
    if (coffee.slug !== undefined && !isString(coffee.slug)) {
      errors.push(`${coffeePath}.slug: texto obligatorio si existe (o elimínalo)`);
    }

    const slug = getCoffeeSlug(coffee);
    if (!slug) {
      errors.push(
        `${coffeePath}: no se pudo generar el slug; completa farm y variety`,
      );
    } else {
      if (!SLUG_RE.test(slug)) {
        errors.push(
          `${coffeePath}.slug: "${slug}" no es válido; usa minúsculas, números y guiones`,
        );
      }
      if (slugs.has(slug)) {
        errors.push(`${coffeePath}.slug: slug duplicado "${slug}" (generado o manual)`);
      }
      slugs.add(slug);
    }

    const id = getCoffeeId(coffee, slug);
    if (ids.has(id)) {
      errors.push(`${coffeePath}.id: id duplicado "${id}" (generado o manual)`);
    }
    ids.add(id);

    if (
      taxonomyKeys.coffeeTypes.size > 0 &&
      isString(coffee.type) &&
      !taxonomyKeys.coffeeTypes.has(coffee.type)
    ) {
      errors.push(
        `${coffeePath}.type: "${coffee.type}" no existe en taxonomy.coffeeTypes ` +
          `(${[...taxonomyKeys.coffeeTypes].join(', ')})`,
      );
    }

    if (
      taxonomyKeys.processes.size > 0 &&
      isString(coffee.process) &&
      !taxonomyKeys.processes.has(coffee.process)
    ) {
      errors.push(
        `${coffeePath}.process: "${coffee.process}" no existe en taxonomy.processes ` +
          `(${[...taxonomyKeys.processes].join(', ')})`,
      );
    }

    if (
      taxonomyKeys.roastLevels.size > 0 &&
      isString(coffee.roastLevel) &&
      !taxonomyKeys.roastLevels.has(coffee.roastLevel)
    ) {
      errors.push(
        `${coffeePath}.roastLevel: "${coffee.roastLevel}" no existe en taxonomy.roastLevels ` +
          `(${[...taxonomyKeys.roastLevels].join(', ')})`,
      );
    }

    if (!isValidDate(coffee.roastDate)) {
      errors.push(`${coffeePath}.roastDate: usa el formato YYYY-MM-DD`);
    }

    if (!isObject(coffee.origin)) {
      errors.push(`${coffeePath}.origin: debe ser un objeto`);
    } else {
      for (const field of ['country', 'region', 'farm']) {
        if (!isString(coffee.origin[field])) {
          errors.push(`${coffeePath}.origin.${field}: texto obligatorio`);
        }
      }

      if (!isNumber(coffee.origin.altitudeMasl) || coffee.origin.altitudeMasl <= 0) {
        errors.push(`${coffeePath}.origin.altitudeMasl: número mayor que 0`);
      }

      if (coffee.origin.coordinates !== undefined) {
        const coords = coffee.origin.coordinates;
        if (!isObject(coords) || !isNumber(coords.lat) || !isNumber(coords.lng)) {
          errors.push(`${coffeePath}.origin.coordinates: debe tener lat y lng numéricos`);
        } else if (
          coords.lat < -90 ||
          coords.lat > 90 ||
          coords.lng < -180 ||
          coords.lng > 180
        ) {
          errors.push(`${coffeePath}.origin.coordinates: lat/lng fuera de rango`);
        }
      }
    }

    if (!isArray(coffee.tastingNotes)) {
      errors.push(`${coffeePath}.tastingNotes: debe ser un array`);
    } else {
      if (coffee.tastingNotes.length === 0) {
        warnings.push(`${coffeePath}.tastingNotes: está vacío`);
      }
      coffee.tastingNotes.forEach((note, noteIndex) => {
        if (!isString(note)) {
          errors.push(`${coffeePath}.tastingNotes[${noteIndex}]: texto obligatorio`);
        }
      });
    }

    if (
      coffee.score !== undefined &&
      (!isNumber(coffee.score) || coffee.score < 0 || coffee.score > 100)
    ) {
      errors.push(`${coffeePath}.score: número entre 0 y 100`);
    }
    if (coffee.priceCop !== undefined && (!isNumber(coffee.priceCop) || coffee.priceCop < 0)) {
      errors.push(`${coffeePath}.priceCop: número mayor o igual que 0`);
    }
    if (
      coffee.packageSizeGr !== undefined &&
      (!isNumber(coffee.packageSizeGr) || coffee.packageSizeGr <= 0)
    ) {
      errors.push(`${coffeePath}.packageSizeGr: número mayor que 0`);
    }
    if (coffee.image !== undefined && !isString(coffee.image)) {
      errors.push(`${coffeePath}.image: texto obligatorio si existe`);
    }
  });

  return slugs;
}

/* ------------------------------------------------------------------ */
/*  Recetas                                                           */
/* ------------------------------------------------------------------ */
function validateRecipeEntry(
  recipe,
  recipePath,
  taxonomyKeys,
  coffeeSlugs,
  recipeIds,
  errors,
  warnings,
) {
  if (!isObject(recipe)) {
    errors.push(`${recipePath}: debe ser un objeto`);
    return;
  }

  for (const field of ['coffeeSlug', 'name', 'method', 'ratio', 'grindSize']) {
    if (!isString(recipe[field])) {
      errors.push(`${recipePath}.${field}: texto obligatorio`);
    }
  }

  if (recipe.id !== undefined && !isString(recipe.id)) {
    errors.push(`${recipePath}.id: texto obligatorio si existe (o elimínalo)`);
  }

  if (isString(recipe.id)) {
    if (recipeIds.has(recipe.id)) {
      errors.push(`${recipePath}.id: id de receta duplicado "${recipe.id}"`);
    }
    recipeIds.add(recipe.id);
  } else {
    uniqueId(
      `recipe-${recipe.coffeeSlug ?? 'sin-cafe'}-${slugify(recipe.name ?? '')}`,
      recipeIds,
    );
  }

  if (isString(recipe.coffeeSlug)) {
    if (!SLUG_RE.test(recipe.coffeeSlug)) {
      errors.push(`${recipePath}.coffeeSlug: usa minúsculas, números y guiones`);
    }
    if (coffeeSlugs && !coffeeSlugs.has(recipe.coffeeSlug)) {
      errors.push(
        `${recipePath}.coffeeSlug: "${recipe.coffeeSlug}" no existe en coffees.json ` +
          `(disponibles: ${[...coffeeSlugs].join(', ') || 'ninguno'})`,
      );
    }
  }

  if (
    taxonomyKeys.methods.size > 0 &&
    isString(recipe.method) &&
    !taxonomyKeys.methods.has(recipe.method)
  ) {
    errors.push(
      `${recipePath}.method: "${recipe.method}" no existe en taxonomy.methods ` +
        `(${[...taxonomyKeys.methods].join(', ')})`,
    );
  }

  for (const field of ['doseGr', 'yieldGr', 'waterTempC', 'brewTimeSec']) {
    if (!isNumber(recipe[field])) {
      errors.push(`${recipePath}.${field}: número obligatorio`);
    }
  }

  if (isNumber(recipe.doseGr) && recipe.doseGr <= 0) {
    errors.push(`${recipePath}.doseGr: debe ser mayor que 0`);
  }
  if (isNumber(recipe.yieldGr) && recipe.yieldGr <= 0) {
    errors.push(`${recipePath}.yieldGr: debe ser mayor que 0`);
  }
  if (isNumber(recipe.waterTempC) && (recipe.waterTempC <= 0 || recipe.waterTempC > 100)) {
    errors.push(`${recipePath}.waterTempC: debe estar entre 0 y 100 °C`);
  }
  if (isNumber(recipe.brewTimeSec) && recipe.brewTimeSec <= 0) {
    errors.push(`${recipePath}.brewTimeSec: debe ser mayor que 0`);
  }

  if (isString(recipe.ratio)) {
    if (!RATIO_RE.test(recipe.ratio)) {
      errors.push(`${recipePath}.ratio: usa el formato "1:15" o "1:16.6"`);
    } else if (
      isNumber(recipe.doseGr) &&
      recipe.doseGr > 0 &&
      isNumber(recipe.yieldGr) &&
      recipe.yieldGr > 0
    ) {
      const [coffeePart, waterPart] = recipe.ratio.split(':').map(Number);
      if (coffeePart > 0 && waterPart > 0) {
        const expected = waterPart / coffeePart;
        const actual = recipe.yieldGr / recipe.doseGr;
        if (Math.abs(expected - actual) / actual > 0.1) {
          warnings.push(
            `${recipePath}.ratio: "${recipe.ratio}" no coincide con dosis/rendimiento ` +
              `(ratio real ${actual.toFixed(2)})`,
          );
        }
      }
    }
  }

  if (!isArray(recipe.steps) || recipe.steps.length === 0) {
    errors.push(`${recipePath}.steps: debe ser un array con al menos un paso`);
  } else {
    recipe.steps.forEach((step, stepIndex) => {
      if (!isString(step)) {
        errors.push(`${recipePath}.steps[${stepIndex}]: texto obligatorio`);
      }
    });
  }

  if (recipe.tips !== undefined) {
    if (!isArray(recipe.tips)) {
      errors.push(`${recipePath}.tips: debe ser un array`);
    } else {
      recipe.tips.forEach((tip, tipIndex) => {
        if (!isString(tip)) {
          errors.push(`${recipePath}.tips[${tipIndex}]: texto obligatorio`);
        }
      });
    }
  }

  if (recipe.filter !== undefined && !isString(recipe.filter)) {
    errors.push(`${recipePath}.filter: texto obligatorio si existe`);
  }

  if (recipe.water !== undefined) {
    if (!isObject(recipe.water)) {
      errors.push(`${recipePath}.water: debe ser un objeto`);
    } else {
      if (!WATER_TYPES.includes(recipe.water.type)) {
        errors.push(
          `${recipePath}.water.type: debe ser uno de ${WATER_TYPES.join(', ')}`,
        );
      }
      if (
        recipe.water.ppm !== undefined &&
        (!isNumber(recipe.water.ppm) || recipe.water.ppm < 0)
      ) {
        errors.push(`${recipePath}.water.ppm: número mayor o igual que 0`);
      }
      if (
        recipe.water.ph !== undefined &&
        (!isNumber(recipe.water.ph) || recipe.water.ph < 0 || recipe.water.ph > 14)
      ) {
        errors.push(`${recipePath}.water.ph: número entre 0 y 14`);
      }
    }
  }
}

function validateRecipes(db, coffeeSlugs, taxonomyKeys, errors, warnings) {
  if (!isObject(db)) {
    errors.push('recipes.json: la raíz debe ser un objeto');
    return null;
  }

  if (!isString(db.version)) {
    errors.push('recipes.json.version: texto obligatorio');
  }
  if (!isValidDateTime(db.updatedAt)) {
    errors.push('recipes.json.updatedAt: fecha ISO inválida');
  }
  if (!isArray(db.recipes)) {
    errors.push('recipes.json.recipes: debe ser un array');
    return null;
  }

  const recipeIds = new Set();
  const recipesByCoffee = new Map();

  db.recipes.forEach((recipe, index) => {
    const recipePath = `recipes[${index}]`;
    validateRecipeEntry(
      recipe,
      recipePath,
      taxonomyKeys,
      coffeeSlugs,
      recipeIds,
      errors,
      warnings,
    );

    if (isObject(recipe) && isString(recipe.coffeeSlug)) {
      recipesByCoffee.set(
        recipe.coffeeSlug,
        (recipesByCoffee.get(recipe.coffeeSlug) ?? 0) + 1,
      );
    }
  });

  return recipesByCoffee;
}

/* ------------------------------------------------------------------ */
/*  Posts                                                             */
/* ------------------------------------------------------------------ */
function validatePosts(db, coffeeSlugs, markdownFiles, errors, warnings) {
  if (!isObject(db)) {
    errors.push('posts.json: la raíz debe ser un objeto');
    return;
  }

  if (!isString(db.version)) {
    errors.push('posts.json.version: texto obligatorio');
  }
  if (!isArray(db.posts)) {
    errors.push('posts.json.posts: debe ser un array');
    return;
  }

  const slugs = new Set();

  db.posts.forEach((post, index) => {
    const postPath = `posts[${index}]`;

    if (!isObject(post)) {
      errors.push(`${postPath}: debe ser un objeto`);
      return;
    }

    for (const field of ['slug', 'title', 'summary', 'readTime']) {
      if (!isString(post[field])) {
        errors.push(`${postPath}.${field}: texto obligatorio`);
      }
    }

    if (isString(post.slug)) {
      if (!SLUG_RE.test(post.slug)) {
        errors.push(`${postPath}.slug: usa minúsculas, números y guiones`);
      }
      if (slugs.has(post.slug)) {
        errors.push(`${postPath}.slug: slug duplicado "${post.slug}"`);
      }
      slugs.add(post.slug);

      const markdownFile = `${post.slug}.md`;
      if (!markdownFiles.has(markdownFile)) {
        errors.push(`${postPath}.slug: falta public/posts/${markdownFile}`);
      }
    }

    if (!isValidDate(post.date)) {
      errors.push(`${postPath}.date: usa el formato YYYY-MM-DD`);
    }

    if (!isArray(post.tags)) {
      errors.push(`${postPath}.tags: debe ser un array`);
    } else {
      if (post.tags.length === 0) {
        warnings.push(`${postPath}.tags: está vacío`);
      }
      post.tags.forEach((tag, tagIndex) => {
        if (!isString(tag)) {
          errors.push(`${postPath}.tags[${tagIndex}]: texto obligatorio`);
        }
      });
    }

    if (!isArray(post.relatedCoffeeSlugs)) {
      errors.push(`${postPath}.relatedCoffeeSlugs: debe ser un array (puede estar vacío)`);
    } else {
      post.relatedCoffeeSlugs.forEach((slug, slugIndex) => {
        if (!isString(slug)) {
          errors.push(`${postPath}.relatedCoffeeSlugs[${slugIndex}]: texto obligatorio`);
          return;
        }
        if (coffeeSlugs && !coffeeSlugs.has(slug)) {
          errors.push(
            `${postPath}.relatedCoffeeSlugs[${slugIndex}]: "${slug}" no existe en coffees.json`,
          );
        }
      });
    }

    if (post.coverImage !== undefined && !isString(post.coverImage)) {
      errors.push(`${postPath}.coverImage: texto obligatorio si existe`);
    }
    if (post.featured !== undefined && typeof post.featured !== 'boolean') {
      errors.push(`${postPath}.featured: debe ser true o false`);
    }
  });

  const listedSlugs = new Set(
    db.posts
      .filter((post) => isObject(post) && isString(post.slug))
      .map((post) => post.slug),
  );

  for (const file of markdownFiles) {
    const slug = file.replace(/\.md$/, '');
    if (!listedSlugs.has(slug)) {
      warnings.push(`public/posts/${file}: no está listado en posts.json`);
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Markdown                                                          */
/* ------------------------------------------------------------------ */
async function validateMarkdownFiles(files, errors, warnings) {
  for (const file of files) {
    const filePath = path.join(POSTS_DIR, file);
    try {
      const content = await fs.readFile(filePath, 'utf8');
      if (!content.trim()) {
        errors.push(`public/posts/${file}: el archivo está vacío`);
      } else if (!/^#\s+\S+/m.test(content)) {
        warnings.push(`public/posts/${file}: no se encontró un encabezado H1 ("# Título")`);
      }
    } catch (error) {
      errors.push(`public/posts/${file}: no se pudo leer (${error.message})`);
    }
  }
}

async function listMarkdownFiles() {
  try {
    return new Set(
      (await fs.readdir(POSTS_DIR)).filter((file) => file.endsWith('.md')),
    );
  } catch (error) {
    if (error.code === 'ENOENT') {
      return new Set();
    }
    throw error;
  }
}

/* ------------------------------------------------------------------ */
/*  Orquestador                                                       */
/* ------------------------------------------------------------------ */
export async function validateContent() {
  const errors = [];
  const warnings = [];

  console.log('🔎 Validando contenido local…\n');

  const taxonomy = await readJson(TAXONOMY_PATH, 'taxonomy.json', errors);
  const coffeesDb = await readJson(COFFEES_PATH, 'coffees.json', errors);
  const recipesDb = await readJson(RECIPES_PATH, 'recipes.json', errors);
  const postsDb = await readJson(POSTS_PATH, 'posts.json', errors);

  const taxonomyKeys = taxonomy
    ? validateTaxonomy(taxonomy, errors, warnings)
    : Object.fromEntries(TAXONOMY_SECTIONS.map((section) => [section, new Set()]));

  const coffeeSlugs = coffeesDb
    ? validateCoffees(coffeesDb, taxonomyKeys, errors, warnings)
    : null;

  const recipesByCoffee = recipesDb
    ? validateRecipes(recipesDb, coffeeSlugs, taxonomyKeys, errors, warnings)
    : null;

  if (coffeeSlugs && recipesByCoffee && coffeesDb) {
    coffeesDb.coffees.forEach((coffee, index) => {
      if (
        isObject(coffee) &&
        isString(coffee.slug) &&
        !recipesByCoffee.has(coffee.slug)
      ) {
        warnings.push(
          `coffees[${index}].slug: "${coffee.slug}" no tiene recetas en recipes.json`,
        );
      }
    });
  }

  const markdownFiles = await listMarkdownFiles();
  await validateMarkdownFiles(markdownFiles, errors, warnings);

  if (postsDb) {
    validatePosts(postsDb, coffeeSlugs, markdownFiles, errors, warnings);
  }

  if (errors.length > 0) {
    console.error(`❌ ${errors.length} error(es):`);
    errors.forEach((message, index) => {
      console.error(`  ${index + 1}. ${message}`);
    });
    console.error('');
  }

  if (warnings.length > 0) {
    console.warn(`⚠️  ${warnings.length} advertencia(s):`);
    warnings.forEach((message, index) => {
      console.warn(`  ${index + 1}. ${message}`);
    });
    console.warn('');
  }

  if (errors.length > 0) {
    console.error('❌ Validación fallida. Corrige los errores antes de generar el sitio.');
  } else {
    const coffeeCount = isArray(coffeesDb?.coffees) ? coffeesDb.coffees.length : 0;
    const recipeCount = isArray(recipesDb?.recipes) ? recipesDb.recipes.length : 0;
    const postCount = isArray(postsDb?.posts) ? postsDb.posts.length : 0;
    console.log(
      `✅ Contenido válido: ${coffeeCount} café(s), ${recipeCount} receta(s), ` +
        `${postCount} post(s), ${markdownFiles.size} archivo(s) Markdown.`,
    );
  }

  return { valid: errors.length === 0, errors, warnings };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  validateContent()
    .then(({ valid }) => {
      if (!valid) {
        process.exitCode = 1;
      }
    })
    .catch((error) => {
      console.error('❌ Error inesperado validando el contenido:', error);
      process.exitCode = 1;
    });
}

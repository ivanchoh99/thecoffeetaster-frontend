import { RenderMode, ServerRoute } from '@angular/ssr';

import { CoffeesDb, PostsDb } from './models/coffee-content.model';
import { coffeeSlug } from './utils/slug';
import coffeesJson from './data/coffees.json';
import postsJson from './data/posts.json';

const coffeesDb = coffeesJson as CoffeesDb;
const postsDb = postsJson as PostsDb;

/**
 * Rutas que Angular prerenderiza en build (SSG).
 *
 * Los parámetros dinámicos se leen directamente de los JSON, de modo que al
 * agregar un café o un artículo editando los datos, la siguiente compilación
 * genera automáticamente su HTML estático.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'cafes', renderMode: RenderMode.Prerender },
  { path: 'blog', renderMode: RenderMode.Prerender },
  { path: 'support', renderMode: RenderMode.Prerender },
  {
    path: 'cafes/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () =>
      coffeesDb.coffees.map((coffee) => ({ slug: coffeeSlug(coffee) })),
  },
  {
    path: 'blog/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => postsDb.posts.map((post) => ({ slug: post.slug })),
  },
  { path: '**', renderMode: RenderMode.Prerender },
];

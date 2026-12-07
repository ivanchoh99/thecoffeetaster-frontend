import { inject } from '@angular/core';
import { SafeHtml } from '@angular/platform-browser';
import { ResolveFn } from '@angular/router';

import { ContentService } from '../../services/content.service';

/**
 * Precarga el HTML del artículo antes de activar la ruta.
 *
 * Durante la prerenderización el router espera a este resolver, de modo que
 * el HTML estático incluye el contenido del Markdown.
 */
export const postHtmlResolver: ResolveFn<SafeHtml | null> = async (route) => {
  const slug = route.paramMap.get('slug');
  const content = inject(ContentService);

  if (!slug || !content.getPost(slug)) {
    return null;
  }

  return content.getPostHtml(slug);
};

/** Título SEO del artículo, resuelto desde posts.json. */
export const postTitleResolver: ResolveFn<string> = (route) => {
  const slug = route.paramMap.get('slug');
  const post = slug ? inject(ContentService).getPost(slug) : undefined;
  return post ? `${post.title} — TheCoffeeTaster` : 'Artículo — TheCoffeeTaster';
};

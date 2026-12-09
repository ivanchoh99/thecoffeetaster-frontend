import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';

import { ContentService } from '../../services/content.service';

/** Título SEO del café, resuelto desde coffees.json. */
export const coffeeTitleResolver: ResolveFn<string> = (route) => {
  const content = inject(ContentService);
  const slug = route.paramMap.get('slug');
  const coffee = slug ? content.getCoffee(slug) : undefined;

  return coffee
    ? `${content.coffeeName(coffee)} — TheCoffeeTaster`
    : 'Café — TheCoffeeTaster';
};

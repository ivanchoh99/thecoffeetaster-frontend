import { Routes } from '@angular/router';

import { coffeeTitleResolver } from './page/coffee-detail/coffee-detail.resolver';
import { postHtmlResolver, postTitleResolver } from './page/blog-post/blog-post.resolver';

export const routes: Routes = [
  {
    path: '',
    title: 'TheCoffeeTaster — Café de especialidad, recetas y bitácora',
    loadComponent: () => import('./page/home/home').then((m) => m.Home),
  },
  {
    path: 'cafes',
    title: 'Cafés probados — TheCoffeeTaster',
    loadComponent: () => import('./page/coffees/coffee-list').then((m) => m.CoffeeList),
  },
  {
    path: 'cafes/:slug',
    title: coffeeTitleResolver,
    loadComponent: () =>
      import('./page/coffee-detail/coffee-detail').then((m) => m.CoffeeDetail),
  },
  {
    path: 'blog',
    title: 'Blog — TheCoffeeTaster',
    loadComponent: () => import('./page/blog/blog-index').then((m) => m.BlogIndex),
  },
  {
    path: 'blog/:slug',
    title: postTitleResolver,
    resolve: { postHtml: postHtmlResolver },
    loadComponent: () => import('./page/blog-post/blog-post').then((m) => m.BlogPost),
  },
  {
    path: 'support',
    title: 'Apoya el proyecto — TheCoffeeTaster',
    loadComponent: () => import('./page/support/support').then((m) => m.Support),
  },
  {
    path: '**',
    redirectTo: '',
  },
];

import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

import { authGuard } from './auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./page/home/home').then((m) => m.Home),
  },
  {
    path: 'preview',
    canActivate: [authGuard],
    loadComponent: () => import('./page/preview/preview').then((m) => m.Preview),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./auth/pages/login/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./auth/pages/register/register-page.component').then((m) => m.RegisterPageComponent),
  },
  {
    path: 'password-recovery',
    loadComponent: () =>
      import('./auth/pages/password-recovery/password-recovery-page.component').then(
        (m) => m.PasswordRecoveryPageComponent,
      ),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./auth/pages/password-reset/password-reset-page.component').then(
        (m) => m.PasswordResetPageComponent,
      ),
  },
  {
    path: '403',
    loadComponent: () =>
      import('./auth/pages/forbidden/forbidden-page.component').then(
        (m) => m.ForbiddenPageComponent,
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];

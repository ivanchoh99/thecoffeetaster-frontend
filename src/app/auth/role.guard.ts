import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';
import { Role } from './models/auth.models';

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const requiredRole = route.data?.['requiredRole'] as Role | Role[] | undefined;
  if (!requiredRole) {
    return true;
  }

  const user = auth.currentUser();
  if (!user) {
    return router.createUrlTree(['/login']);
  }

  const allowed = Array.isArray(requiredRole)
    ? requiredRole.includes(user.role)
    : user.role === requiredRole;

  return allowed ? true : router.createUrlTree(['/403']);
};

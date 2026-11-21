import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';

import { AuthService } from './auth.service';

const NO_RETRY_PATTERN = /\/(login|register|refresh|password-recovery|password-reset|logout)$/;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  let request = req;
  if (request.url.startsWith('/api/')) {
    request = request.clone({ withCredentials: true });
  }

  const token = auth.accessToken();
  if (token) {
    request = request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(request).pipe(
    catchError((error: unknown) => {
      const isUnauthorized = error instanceof HttpErrorResponse && error.status === 401;
      const canRetry = isUnauthorized && !NO_RETRY_PATTERN.test(req.url);

      if (!canRetry) {
        return throwError(() => error);
      }

      return auth.refresh().pipe(
        switchMap((newToken) =>
          next(
            req.clone({
              withCredentials: true,
              setHeaders: { Authorization: `Bearer ${newToken}` },
            }),
          ),
        ),
        catchError((refreshError: unknown) => {
          auth.clearSession();
          void router.navigate(['/login'], { queryParams: { reason: 'expired' } });
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};

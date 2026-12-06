import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, switchMap, tap } from 'rxjs';

import {
  ApiResponse,
  CurrentUserResponse,
  LoginRequest,
  LoginResponse,
  PasswordRecoveryRequest,
  PasswordResetRequest,
  RefreshResponse,
  RegisterRequest,
  UserProfile,
} from './models/auth.models';

const API_BASE = '/api/v1/auth';
const PREVENTIVE_REFRESH_MARGIN_MS = 60_000;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _accessToken = signal<string | null>(null);
  readonly accessToken = this._accessToken.asReadonly();

  private readonly _currentUser = signal<UserProfile | null>(null);
  readonly currentUser = this._currentUser.asReadonly();

  readonly isAuthenticated = computed(() => this._currentUser() !== null);

  private refreshTimer: ReturnType<typeof setTimeout> | null = null;

  login(payload: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<ApiResponse<LoginResponse>>(`${API_BASE}/login`, payload, { withCredentials: true })
      .pipe(
        map((response) => response.data),
        tap((data) => this.applySession(data)),
      );
  }

  register(payload: RegisterRequest): Observable<LoginResponse> {
    return this.http
      .post<ApiResponse<LoginResponse>>(`${API_BASE}/register`, payload, { withCredentials: true })
      .pipe(
        map((response) => response.data),
        tap((data) => this.applySession(data)),
      );
  }

  refresh(): Observable<string> {
    return this.http
      .post<ApiResponse<RefreshResponse>>(`${API_BASE}/refresh`, {}, { withCredentials: true })
      .pipe(
        map((response) => response.data.accessToken),
        tap((token) => {
          this._accessToken.set(token);
          this.schedulePreventiveRefresh(token);
        }),
      );
  }

  getCurrentUser(): Observable<UserProfile> {
    return this.http.get<ApiResponse<CurrentUserResponse>>(`${API_BASE}/me`).pipe(
      map((response) => response.data.user),
      tap((user) => this._currentUser.set(user)),
    );
  }

  logout(): Observable<void> {
    return this.http
      .post<ApiResponse<null>>(`${API_BASE}/logout`, {}, { withCredentials: true })
      .pipe(
        tap(() => this.clearSession()),
        map(() => undefined),
        catchError(() => {
          this.clearSession();
          return of(undefined);
        }),
      );
  }

  logoutAllDevices(): Observable<void> {
    return this.http
      .post<ApiResponse<{ revokedTokens: number }>>(
        `${API_BASE}/logout-all-devices`,
        {},
        { withCredentials: true },
      )
      .pipe(
        tap(() => this.clearSession()),
        map(() => undefined),
      );
  }

  requestPasswordRecovery(email: string): Observable<void> {
    const payload: PasswordRecoveryRequest = { email };
    return this.http
      .post<ApiResponse<null>>(`${API_BASE}/password-recovery`, payload)
      .pipe(map(() => undefined));
  }

  resetPassword(payload: PasswordResetRequest): Observable<void> {
    return this.http
      .post<ApiResponse<null>>(`${API_BASE}/password-reset`, payload)
      .pipe(map(() => undefined));
  }

  /**
   * Called at app startup. Tries /me, and on failure attempts a refresh + retry.
   */
  restoreSession(): Observable<boolean> {
    return this.getCurrentUser().pipe(
      map(() => true),
      catchError(() =>
        this.refresh().pipe(
          switchMap(() => this.getCurrentUser()),
          map(() => true),
          catchError(() => {
            this.clearSession();
            return of(false);
          }),
        ),
      ),
    );
  }

  schedulePreventiveRefresh(accessToken: string): void {
    this.cancelPreventiveRefresh();
    const exp = this.decodeExp(accessToken);
    if (exp === null) {
      return;
    }
    const delay = exp * 1000 - Date.now() - PREVENTIVE_REFRESH_MARGIN_MS;
    if (delay <= 0) {
      this.refresh().subscribe({ error: () => this.clearSession() });
      return;
    }
    this.refreshTimer = setTimeout(() => {
      this.refresh().subscribe({ error: () => this.clearSession() });
    }, delay);
  }

  cancelPreventiveRefresh(): void {
    if (this.refreshTimer !== null) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  clearSession(): void {
    this.cancelPreventiveRefresh();
    this._accessToken.set(null);
    this._currentUser.set(null);
  }

  private applySession(login: LoginResponse): void {
    this._accessToken.set(login.accessToken);
    this._currentUser.set(login.user);
    this.schedulePreventiveRefresh(login.accessToken);
  }

  private decodeExp(token: string): number | null {
    try {
      const payload = token.split('.')[1];
      if (!payload) {
        return null;
      }
      const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
      const parsed: unknown = JSON.parse(atob(normalized));
      if (typeof parsed === 'object' && parsed !== null && 'exp' in parsed) {
        const exp = (parsed as { exp?: unknown }).exp;
        return typeof exp === 'number' ? exp : null;
      }
      return null;
    } catch {
      return null;
    }
  }
}

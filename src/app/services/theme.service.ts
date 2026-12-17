import { isPlatformBrowser } from '@angular/common';
import { DOCUMENT, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'thecoffeetaster-theme';

/**
 * Controla el tema claro/oscuro de toda la aplicación.
 *
 * - Al cargar, respeta la elección guardada o, si no existe, la preferencia
 *   del sistema (el script inline de index.html evita el destello inicial).
 * - Si el usuario nunca eligió manualmente, sigue los cambios del sistema.
 * - Al alternar con el botón, la elección se guarda en localStorage.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly media = this.isBrowser
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

  readonly theme = signal<Theme>(this.readInitialTheme());

  constructor() {
    if (!this.isBrowser) {
      return;
    }

    this.apply(this.theme());
    this.media?.addEventListener('change', this.onSystemChange);
  }

  toggle(): void {
    this.apply(this.theme() === 'dark' ? 'light' : 'dark', true);
  }

  private readonly onSystemChange = (event: MediaQueryListEvent): void => {
    if (this.hasStoredPreference()) {
      return;
    }

    this.apply(event.matches ? 'dark' : 'light');
  };

  private readInitialTheme(): Theme {
    if (!this.isBrowser) {
      return 'light';
    }

    const current = this.document.documentElement.dataset['theme'];
    if (current === 'light' || current === 'dark') {
      return current;
    }

    return this.media?.matches ? 'dark' : 'light';
  }

  private apply(theme: Theme, persist = false): void {
    this.theme.set(theme);

    if (!this.isBrowser) {
      return;
    }

    this.document.documentElement.dataset['theme'] = theme;

    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, theme);
      } catch {
        // Almacenamiento no disponible (modo privado, permisos): seguimos en memoria.
      }
    }
  }

  private hasStoredPreference(): boolean {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      return stored === 'light' || stored === 'dark';
    } catch {
      return false;
    }
  }
}

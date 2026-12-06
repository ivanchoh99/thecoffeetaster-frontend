import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden-page',
  imports: [MatButtonModule, RouterLink],
  template: `
    <main class="auth-page">
      <section class="auth-card">
        <p class="auth-eyebrow">Error 403</p>
        <h1>Acceso denegado</h1>
        <p class="auth-subtitle">No tienes permisos para ver esta página.</p>
        <a mat-flat-button routerLink="/">Volver al inicio</a>
      </section>
    </main>
  `,
  styleUrl: '../auth-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForbiddenPageComponent {}

import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { authErrorMessageFromHttp } from '../../auth-error-messages';
import { AuthService } from '../../auth.service';

function passwordsMatch(control: AbstractControl): ValidationErrors | null {
  const password = control.get('newPassword')?.value;
  const confirmation = control.get('newPasswordConfirm')?.value;
  return password === confirmation ? null : { mismatch: true };
}

@Component({
  selector: 'app-password-reset-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    RouterLink,
  ],
  templateUrl: './password-reset-page.component.html',
  styleUrl: '../auth-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PasswordResetPageComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly token = this.route.snapshot.queryParamMap.get('token');

  readonly form = this.fb.group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      newPasswordConfirm: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  readonly loading = signal(false);
  readonly error = signal<string | null>(
    this.token ? null : 'El enlace no contiene un token válido.',
  );

  submit(): void {
    if (!this.token) {
      this.error.set('El enlace no contiene un token válido.');
      return;
    }
    if (this.form.invalid || this.loading()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    const values = this.form.getRawValue();
    this.auth
      .resetPassword({
        token: this.token,
        newPassword: values.newPassword,
        newPasswordConfirm: values.newPasswordConfirm,
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          void this.router.navigate(['/login'], { queryParams: { reason: 'password_changed' } });
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(authErrorMessageFromHttp(error));
        },
      });
  }
}

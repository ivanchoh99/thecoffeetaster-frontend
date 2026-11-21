import { HttpErrorResponse } from '@angular/common/http';

export const AUTH_ERROR_MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'Email o contraseña incorrectos.',
  ACCOUNT_LOCKED:
    'La cuenta está bloqueada temporalmente por demasiados intentos fallidos. Inténtalo más tarde.',
  EMAIL_ALREADY_REGISTERED: 'Este email ya está en uso.',
  INVALID_RESET_TOKEN: 'El enlace de recuperación no es válido o ha caducado. Solicita uno nuevo.',
  SESSION_EXPIRED: 'Tu sesión ha caducado. Inicia sesión de nuevo.',
  SESSION_INVALIDATED: 'Tu sesión ha sido invalidada. Inicia sesión de nuevo.',
  PASSWORD_COMPLEXITY:
    'La contraseña no cumple los requisitos: mínimo 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial (@$!%*?&).',
  PASSWORDS_DO_NOT_MATCH: 'Las contraseñas no coinciden.',
  INVALID_EMAIL: 'El email no tiene un formato válido.',
  VALIDATION_ERROR: 'Revisa los datos del formulario.',
  RATE_LIMITED: 'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
  NETWORK_ERROR: 'Error de red. Revisa tu conexión e inténtalo de nuevo.',
};

export function authErrorMessage(code: string | undefined, fallback?: string): string {
  if (code && AUTH_ERROR_MESSAGES[code]) {
    return AUTH_ERROR_MESSAGES[code];
  }
  return fallback || 'Ha ocurrido un error inesperado. Inténtalo de nuevo.';
}

export function authErrorMessageFromHttp(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return authErrorMessage(undefined);
  }
  if (error.status === 0) {
    return authErrorMessage('NETWORK_ERROR');
  }
  const body = error.error as
    | { data?: { code?: string; message?: string }; message?: string }
    | null;
  return authErrorMessage(body?.data?.code, body?.data?.message ?? body?.message);
}

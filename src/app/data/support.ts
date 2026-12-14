/**
 * Configuración de apoyo al proyecto.
 *
 * Para cambiar los enlaces o el QR no hace falta tocar los componentes:
 * edita este archivo y reemplaza `public/bre-b-qr.svg` por tu QR real.
 */
export interface SupportConfig {
  /** URL del perfil de Ko-fi (reemplaza TU_USUARIO por el tuyo). */
  kofiUrl: string;
  /** Ruta del QR de Bre-B dentro de `public/`. */
  breBQr: string;
  /** Llave de Bre-B que se muestra como texto. */
  breBKey: string;
  /** Nombre del titular de la cuenta Bre-B. */
  breBHolder: string;
}

export const SUPPORT: SupportConfig = {
  kofiUrl: 'https://ko-fi.com/ivanhernancarvajalacevedo',
  breBQr: 'bre-b-qr.svg',
  breBKey: '@NEQUIIVA21508',
  breBHolder: 'Iván Carvajal',
};

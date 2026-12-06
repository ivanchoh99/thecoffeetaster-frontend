import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { NGX_EDITORJS_OPTIONS } from '@tmdjr/ngx-editor-js2';

import { routes } from './app.routes';
import { AuthService } from './auth/auth.service';
import { authInterceptor } from './auth/auth.interceptor';
import {
  ListBlockComponent,
  QuoteBlockComponent,
  TableBlockComponent,
  TextBlockComponent,
} from './shared/editor-blocks';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideAnimationsAsync(),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideAppInitializer(() => inject(AuthService).restoreSession()),
    {
      provide: NGX_EDITORJS_OPTIONS,
      useValue: {
        consumerSupportedBlocks: [
          {
            name: 'Cita',
            componentInstanceName: 'QuoteBlockComponent',
            component: QuoteBlockComponent,
          },
          {
            name: 'Lista',
            componentInstanceName: 'ListBlockComponent',
            component: ListBlockComponent,
          },
          {
            name: 'Tabla',
            componentInstanceName: 'TableBlockComponent',
            component: TableBlockComponent,
          },
          {
            name: 'Texto',
            componentInstanceName: 'TextBlockComponent',
            component: TextBlockComponent,
          },
        ],
      },
    },
  ],
};

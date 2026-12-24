import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeEs from '@angular/common/locales/es';
import localePt from '@angular/common/locales/pt';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, TitleStrategy, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { idiomaInterceptor } from './idioma/idioma-interceptor';
import { TituloTraduzido } from './idioma/titulo-traduzido';

// O Angular só traz o formato americano ('en'). Estas linhas carregam o brasileiro e o espanhol:
// 1.499,00 e 31/12/2026. Sem elas, os pipes number, currency e date falham nesses idiomas.
registerLocaleData(localePt, 'pt-BR');
registerLocaleData(localeEs, 'es');

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding: ?busca=cafe na URL preenche o input busca() do componente da rota.
    provideRouter(routes, withComponentInputBinding()),
    { provide: TitleStrategy, useExisting: TituloTraduzido },
    provideHttpClient(withInterceptors([idiomaInterceptor])),
  ],
};

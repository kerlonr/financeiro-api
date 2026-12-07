import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localePt from '@angular/common/locales/pt';
import {
  ApplicationConfig,
  DEFAULT_CURRENCY_CODE,
  inject,
  LOCALE_ID,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { DateAdapter, MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerIntl } from '@angular/material/datepicker';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import { MAT_ICON_DEFAULT_OPTIONS } from '@angular/material/icon';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { routes } from './app.routes';
import { CalendarioPt, DatasPt } from './common/calendario-pt';
import { AuthService } from './pages/auth/services/auth.service';
import { sessaoInterceptor } from './pages/auth/services/sessao.interceptor';

registerLocaleData(localePt);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([sessaoInterceptor])),
    // Antes da primeira tela, descobre se o navegador ainda tem uma sessão válida.
    provideAppInitializer(() => firstValueFrom(inject(AuthService).carregarUsuario())),
    provideNativeDateAdapter(),
    { provide: DateAdapter, useClass: DatasPt },
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    { provide: DEFAULT_CURRENCY_CODE, useValue: 'BRL' },
    { provide: MAT_DATE_LOCALE, useValue: 'pt-BR' },
    { provide: MatDatepickerIntl, useClass: CalendarioPt },
    { provide: MAT_ICON_DEFAULT_OPTIONS, useValue: { fontSet: 'material-symbols-outlined' } },
    {
      provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
      // "dynamic": a mensagem de erro empurra o próximo campo em vez de ficar por cima dele.
      useValue: { appearance: 'outline', subscriptSizing: 'dynamic' },
    },
  ],
};

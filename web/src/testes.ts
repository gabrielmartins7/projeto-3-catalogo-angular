/**
 * Roda antes de cada arquivo de teste (setupFiles, no angular.json).
 *
 * O navegador simulado dos testes é americano (en-US), e a tela abriria em inglês. Aqui ele fica como o de um
 * usuário que já escolheu português; quem testa outro idioma troca dentro do próprio teste.
 */
import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import localePt from '@angular/common/locales/pt';
import { CHAVE_NO_NAVEGADOR } from './app/idioma/idioma-service';

registerLocaleData(localePt, 'pt-BR');
registerLocaleData(localeEs, 'es');

beforeEach(() => localStorage.setItem(CHAVE_NO_NAVEGADOR, 'pt-BR'));

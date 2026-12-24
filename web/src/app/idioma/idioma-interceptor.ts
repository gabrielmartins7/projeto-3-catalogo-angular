import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { IdiomaService } from './idioma-service';

/**
 * Interceptor: passa por TODA requisição antes de ela sair. Este põe o idioma escolhido no header:
 *   Accept-Language: en
 * A API responde os erros nesse idioma. O navegador já manda um Accept-Language, mas com o idioma DELE, e o
 * usuário pode ter escolhido outro na tela.
 *
 * clone: a requisição é imutável; altera-se uma cópia.
 */
export const idiomaInterceptor: HttpInterceptorFn = (requisicao, proximo) =>
  proximo(requisicao.clone({ setHeaders: { 'Accept-Language': inject(IdiomaService).idioma() } }));

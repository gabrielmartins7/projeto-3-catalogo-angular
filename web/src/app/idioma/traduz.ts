import { inject, Pipe, PipeTransform } from '@angular/core';
import { IdiomaService, Parametros } from './idioma-service';
import { Chave } from './textos/pt-br';

/**
 * Traduz no template:
 *   {{ 'form.salvar' | traduz }}
 *   {{ 'paginador.posicao' | traduz: { atual: 2, total: 50 } }}
 *
 * pure: false é necessário. Um pipe puro só roda de novo quando o ARGUMENTO muda; na troca de idioma a
 * chave continua a mesma, e o texto ficaria no idioma antigo.
 */
@Pipe({ name: 'traduz', pure: false })
export class Traduz implements PipeTransform {
  private readonly idiomaService = inject(IdiomaService);

  /** "chave: Chave", e não string: 'form.salvarr' é erro de compilação, até dentro do HTML. */
  transform(chave: Chave, parametros?: Parametros): string {
    return this.idiomaService.traduzir(chave, parametros);
  }
}

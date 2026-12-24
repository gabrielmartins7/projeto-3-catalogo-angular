import { httpResource, HttpResourceRef } from '@angular/common/http';
import { Service } from '@angular/core';
import { FiltroDeProdutos, Pagina, ProdutoResumo } from './produto';

/** Conversa com /api/produtos. @Service() é o atalho do Angular 22 para um serviço único na aplicação. */
@Service()
export class ProdutoService {
  /**
   * Devolve a listagem como signals (value, isLoading, error).
   *
   * Recebe uma FUNÇÃO, e não o filtro pronto. O httpResource anota quais signals ela leu e, quando algum
   * muda, busca de novo sozinho.
   *
   * Ele também CANCELA a requisição anterior. Sem isso haveria uma corrida: você busca "ca", depois
   * "cafe"; se a resposta de "ca" chegar por último, a tela mostraria o resultado errado.
   *
   * Só pode ser chamado na criação de um componente (contexto de injeção), porque o resource morre com ele.
   */
  listar(filtro: () => FiltroDeProdutos): HttpResourceRef<Pagina<ProdutoResumo> | undefined> {
    return httpResource<Pagina<ProdutoResumo>>(() => ({
      url: '/api/produtos',
      params: semVazios(filtro()),
    }));
  }
}

/** Tira o que não foi preenchido: { busca: 'cafe', categoria: undefined } vira ?busca=cafe. */
function semVazios(filtro: FiltroDeProdutos): Record<string, string> {
  return Object.fromEntries(Object.entries(filtro).filter(([, valor]) => !!valor));
}

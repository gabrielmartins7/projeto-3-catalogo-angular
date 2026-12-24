import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { IdiomaService } from '../idioma/idioma-service';
import {
  CadastroDeProduto,
  EdicaoDeProduto,
  FiltroDeProdutos,
  Pagina,
  ProdutoDetalhe,
  ProdutoResumo,
} from './produto';

/** Conversa com /api/produtos. @Service() é o atalho do Angular 22 para um serviço único na aplicação. */
@Service()
export class ProdutoService {
  private readonly httpClient = inject(HttpClient);
  private readonly idiomaService = inject(IdiomaService);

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
    return httpResource<Pagina<ProdutoResumo>>(() => {
      // Ler o idioma aqui faz a lista ser pedida de novo quando ele muda. É o que traduz um erro de filtro
      // já na tela, porque esse texto vem da API. (O header quem põe é o idiomaInterceptor.)
      this.idiomaService.idioma();
      return { url: '/api/produtos', params: semVazios(filtro()) };
    });
  }

  /**
   * Um produto, para edição. Sem id (cadastro), devolve undefined e o httpResource não busca nada.
   *
   * Este NÃO lê o idioma, de propósito: buscar de novo apagaria o que o usuário já digitou.
   */
  buscar(id: () => string | undefined): HttpResourceRef<ProdutoDetalhe | undefined> {
    return httpResource<ProdutoDetalhe>(() => {
      const valor = id();
      return valor === undefined ? undefined : `/api/produtos/${encodeURIComponent(valor)}`;
    });
  }

  /**
   * Gravações usam HttpClient, e não httpResource. O resource refaz ou cancela o pedido quando um signal
   * muda: ótimo para ler, perigoso para gravar. firstValueFrom troca o Observable por uma Promise.
   */
  cadastrar(produto: CadastroDeProduto): Promise<ProdutoDetalhe> {
    return firstValueFrom(this.httpClient.post<ProdutoDetalhe>('/api/produtos', produto));
  }

  editar(id: number, produto: EdicaoDeProduto): Promise<ProdutoDetalhe> {
    return firstValueFrom(this.httpClient.put<ProdutoDetalhe>(`/api/produtos/${id}`, produto));
  }
}

/** Tira o que não foi preenchido: { busca: 'cafe', categoria: undefined } vira ?busca=cafe. */
function semVazios(filtro: FiltroDeProdutos): Record<string, string> {
  return Object.fromEntries(Object.entries(filtro).filter(([, valor]) => !!valor));
}

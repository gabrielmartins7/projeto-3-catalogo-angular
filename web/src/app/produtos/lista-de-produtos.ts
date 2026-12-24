import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { lerErroDaApi } from '../erro-da-api';
import { Filtros } from './filtros';
import { Paginador } from './paginador';
import { FiltroDeProdutos, Pagina, ProdutoResumo } from './produto';
import { ProdutoService } from './produto-service';
import { TabelaDeProdutos } from './tabela-de-produtos';

/**
 * A tela de listagem. O filtro mora na URL, e o caminho é sempre o mesmo, num sentido só:
 *
 *   usuário mexe -> navegar() muda a URL -> os input() mudam -> filtro() muda -> httpResource busca
 *
 * Como ninguém guarda uma segunda cópia do filtro, F5, Voltar, favorito e link enviado a um colega
 * funcionam de graça.
 */
@Component({
  selector: 'app-lista-de-produtos',
  imports: [DecimalPipe, Filtros, Paginador, RouterLink, TabelaDeProdutos],
  template: `
    <h2>Produtos</h2>
    <p><a routerLink="/produtos/novo" queryParamsHandling="preserve">Novo produto</a></p>

    <app-filtros [filtro]="filtro()" [erros]="erro()?.campos ?? {}" (mudou)="filtrar($event)" />

    @if (erro(); as erro) {
      <!-- role="alert": o leitor de tela interrompe e lê na hora. -->
      <div role="alert" class="erro">
        <p>{{ erro.mensagem }}</p>
        <!-- Campos que não aparecem no filtro, como ?pagina=abc digitado na URL. -->
        @for (aviso of errosSemCampo(); track aviso) {
          <p>{{ aviso }}</p>
        }
      </div>
      @if (erro.podeRepetir) {
        <button type="button" (click)="produtos.reload()">Tentar de novo</button>
      }
    } @else {
      <!-- role="status": anuncia o total novo sem tirar o foco de quem está digitando. -->
      <p role="status">
        @if (pagina(); as pagina) {
          @if (pagina.total === 0) {
            Nenhum produto encontrado.
          } @else if (pagina.total === 1) {
            1 produto encontrado.
          } @else {
            {{ pagina.total | number }} produtos encontrados.
          }
        } @else {
          Carregando...
        }
      </p>

      @if (pagina(); as pagina) {
        @if (pagina.itens.length > 0) {
          <!-- aria-busy + opacidade: os dados na tela são os antigos, e os novos estão chegando. -->
          <app-tabela-de-produtos
            [class.carregando]="produtos.isLoading()"
            [attr.aria-busy]="produtos.isLoading()"
            [produtos]="pagina.itens"
            [ordem]="ordem() || 'nome,asc'"
            (ordemMudou)="navegar({ ordem: $event })"
          />
          <app-paginador [pagina]="pagina.pagina" [totalPaginas]="pagina.totalPaginas" />
        } @else if (pagina.total > 0) {
          <!-- Link antigo para a página 40, mas hoje só existem 12. -->
          <p>
            Esta página não existe mais.
            <a [routerLink]="[]" [queryParams]="{ pagina: null }" queryParamsHandling="merge"
              >Ir para a primeira</a
            >
          </p>
        }
      }
    }
  `,
  styles: `
    .carregando {
      opacity: 0.5;
    }
  `,
})
export class ListaDeProdutos {
  private readonly produtoService = inject(ProdutoService);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);

  // Um input por parâmetro da URL. Quem os preenche é o roteador (withComponentInputBinding).
  // Exemplo: /produtos?busca=cafe faz busca() valer 'cafe', e os outros, undefined.
  readonly busca = input<string>();
  readonly categoria = input<string>();
  readonly precoMin = input<string>();
  readonly precoMax = input<string>();
  readonly ordem = input<string>();
  // "numeroDaPagina" por dentro, "pagina" na URL: o nome pagina já é usado pelos dados, logo abaixo.
  readonly numeroDaPagina = input<string | undefined>(undefined, { alias: 'pagina' });

  protected readonly filtro = computed<FiltroDeProdutos>(() => ({
    busca: this.busca(),
    categoria: this.categoria(),
    precoMin: this.precoMin(),
    precoMax: this.precoMax(),
    ordem: this.ordem(),
    pagina: this.numeroDaPagina(),
  }));

  protected readonly produtos = this.produtoService.listar(this.filtro);

  /**
   * A última página recebida. Ao trocar de filtro, o value() do resource volta a undefined até a resposta
   * chegar, e a tabela piscaria a cada busca. Aqui, enquanto carrega, vale a anterior.
   */
  protected readonly pagina = linkedSignal<
    Pagina<ProdutoResumo> | undefined,
    Pagina<ProdutoResumo> | undefined
  >({
    // hasValue() antes de value(): com erro, ler value() lança exceção.
    source: () => (this.produtos.hasValue() ? this.produtos.value() : undefined),
    computation: (nova, anterior) => nova ?? anterior?.value,
  });

  protected readonly erro = computed(() => {
    const erro = this.produtos.error();
    return erro ? lerErroDaApi(erro) : undefined;
  });

  /** Erros que não têm campo no filtro para aparecer embaixo. */
  protected readonly errosSemCampo = computed(() =>
    Object.entries(this.erro()?.campos ?? {})
      .filter(([campo]) => campo !== 'precoMin' && campo !== 'precoMax')
      .map(([campo, mensagem]) => `${campo}: ${mensagem}`),
  );

  /**
   * Filtro novo. A digitação SUBSTITUI o endereço no histórico; sem isso, o botão Voltar passaria por
   * "caf", "ca", "c"... As outras mudanças entram no histórico normalmente.
   */
  protected filtrar(mudanca: FiltroDeProdutos): void {
    const digitando = Object.keys(mudanca).join() === 'busca';
    this.navegar(mudanca, digitando);
  }

  /**
   * Troca só os parâmetros informados. A página é sempre descartada: quem estava na 7 de "todos" e
   * filtra por livros quer ver a primeira de livros. Valor null remove o parâmetro da URL.
   */
  protected navegar(mudanca: FiltroDeProdutos, replaceUrl = false): void {
    const queryParams = Object.fromEntries(
      Object.entries({ ...mudanca, pagina: null }).map(([nome, valor]) => [nome, valor || null]),
    );
    void this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }
}

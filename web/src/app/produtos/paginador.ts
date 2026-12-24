import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FOCAR_TITULO } from '../foco-service';
import { Traduz } from '../idioma/traduz';

/**
 * Anterior, Próxima e "Página 2 de 50".
 *
 * São LINKS, e não botões, porque levam a outro endereço: dá para abrir em nova aba e copiar.
 * O queryParamsHandling="merge" troca só a página e mantém os outros filtros da URL.
 *
 * Na última página o link "Próxima" some, e o foco sumiria com ele. O [state] pede ao FocoService que o leve
 * ao título da lista, de onde se lê a página nova desde o começo.
 */
@Component({
  selector: 'app-paginador',
  imports: [RouterLink, Traduz],
  template: `
    <nav [attr.aria-label]="'paginador.titulo' | traduz">
      @if (pagina() > 0) {
        <a
          [routerLink]="[]"
          [queryParams]="anterior()"
          [state]="focarTitulo"
          queryParamsHandling="merge"
          >{{ 'paginador.anterior' | traduz }}</a
        >
      }
      <!-- aria-live: o leitor de tela anuncia "Página 2 de 50" quando o texto muda. -->
      <span aria-live="polite">{{
        'paginador.posicao' | traduz: { atual: pagina() + 1, total: totalPaginas() }
      }}</span>
      @if (pagina() + 1 < totalPaginas()) {
        <a
          [routerLink]="[]"
          [queryParams]="{ pagina: pagina() + 1 }"
          [state]="focarTitulo"
          queryParamsHandling="merge"
          >{{ 'paginador.proxima' | traduz }}</a
        >
      }
    </nav>
  `,
  styles: `
    nav {
      display: flex;
      align-items: center;
      gap: 1rem;
    }
  `,
})
export class Paginador {
  /** Começa em 0, como na API. */
  readonly pagina = input.required<number>();
  readonly totalPaginas = input.required<number>();

  protected readonly focarTitulo = FOCAR_TITULO;

  /** Na primeira página, null REMOVE o parâmetro: a URL fica limpa, sem ?pagina=0. */
  protected readonly anterior = computed(() => ({
    pagina: this.pagina() > 1 ? this.pagina() - 1 : null,
  }));
}

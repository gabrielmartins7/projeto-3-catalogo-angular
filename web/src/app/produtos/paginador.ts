import { DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Anterior, Próxima e "Página 2 de 50".
 *
 * São LINKS, e não botões, porque levam a outro endereço: dá para abrir em nova aba e copiar.
 * O queryParamsHandling="merge" troca só a página e mantém os outros filtros da URL.
 */
@Component({
  selector: 'app-paginador',
  imports: [DecimalPipe, RouterLink],
  template: `
    <nav aria-label="Páginas de produtos">
      @if (pagina() > 0) {
        <a [routerLink]="[]" [queryParams]="anterior()" queryParamsHandling="merge">Anterior</a>
      }
      <span>Página {{ pagina() + 1 | number }} de {{ totalPaginas() | number }}</span>
      @if (pagina() + 1 < totalPaginas()) {
        <a [routerLink]="[]" [queryParams]="{ pagina: pagina() + 1 }" queryParamsHandling="merge"
          >Próxima</a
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

  /** Na primeira página, null REMOVE o parâmetro: a URL fica limpa, sem ?pagina=0. */
  protected readonly anterior = computed(() => ({
    pagina: this.pagina() > 1 ? this.pagina() - 1 : null,
  }));
}

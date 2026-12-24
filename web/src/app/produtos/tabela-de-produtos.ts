import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NOME_DA_CATEGORIA, ProdutoResumo } from './produto';

/** Uma coluna. Sem "campo", ela não ordena. O campo é o nome que a API aceita em ?ordem=. */
interface Coluna {
  titulo: string;
  campo?: string;
  numero?: boolean;
}

/** Mostra os produtos e avisa quando o usuário pede outra ordenação. */
@Component({
  selector: 'app-tabela-de-produtos',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, RouterLink],
  template: `
    <table>
      <!-- caption: o título da tabela para o leitor de tela. Fica fora da vista, mas não do áudio. -->
      <caption class="so-leitor">
        Produtos do catálogo
      </caption>
      <thead>
        <tr>
          @for (coluna of colunas; track coluna.titulo) {
            <!-- aria-sort informa a coluna ordenada e a direção a quem não vê a seta. -->
            <th
              scope="col"
              [class.numero]="coluna.numero"
              [attr.aria-sort]="direcaoDe(coluna.campo)"
            >
              @if (coluna.campo; as campo) {
                <!-- Botão de verdade: funciona com Tab e Enter. Um clique no th só funcionaria com mouse. -->
                <button type="button" (click)="ordenar(campo)">
                  {{ coluna.titulo }}
                  <span aria-hidden="true">{{ seta(campo) }}</span>
                </button>
              } @else {
                {{ coluna.titulo }}
              }
            </th>
          }
        </tr>
      </thead>
      <tbody>
        <!-- track pelo id: ao mudar a ordem, o Angular MOVE as linhas em vez de recriar todas. -->
        @for (produto of produtos(); track produto.id) {
          <tr>
            <th scope="row">
              <!-- preserve leva o filtro junto na URL, para a volta cair no mesmo lugar da lista. -->
              <a [routerLink]="['/produtos', produto.id]" queryParamsHandling="preserve">{{
                produto.nome
              }}</a>
            </th>
            <td>{{ produto.sku }}</td>
            <td>{{ nomeDaCategoria[produto.categoria] }}</td>
            <td class="numero">{{ produto.preco | currency }}</td>
            <td class="numero">{{ produto.estoque | number }}</td>
            <td>{{ produto.criadoEm | date: 'shortDate' }}</td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    /* Tela estreita: a tabela rola para o lado, e a página não. */
    :host {
      display: block;
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th,
    td {
      padding: 0.5rem 0.75rem;
      border-bottom: 1px solid var(--borda);
      text-align: start;
      white-space: nowrap;
    }
    tbody th {
      font-weight: 500;
    }
    /* Algarismos da mesma largura, à direita: as casas decimais ficam alinhadas. */
    .numero {
      text-align: end;
      font-variant-numeric: tabular-nums;
    }
    thead button {
      padding: 0;
      border: 0;
      background: none;
      font-weight: inherit;
    }
  `,
})
export class TabelaDeProdutos {
  readonly produtos = input.required<ProdutoResumo[]>();
  /** Ordenação atual, no formato da API: "nome,asc". */
  readonly ordem = input.required<string>();
  readonly ordemMudou = output<string>();

  protected readonly nomeDaCategoria = NOME_DA_CATEGORIA;

  protected readonly colunas: Coluna[] = [
    { titulo: 'Nome', campo: 'nome' },
    { titulo: 'SKU' },
    { titulo: 'Categoria' },
    { titulo: 'Preço', campo: 'preco', numero: true },
    { titulo: 'Estoque', campo: 'estoque', numero: true },
    { titulo: 'Cadastro', campo: 'criadoEm' },
  ];

  /** "preco,desc" vira { campo: 'preco', desc: true }. "preco" sozinho é crescente, como na API. */
  private readonly atual = computed(() => {
    const [campo, direcao] = this.ordem().split(',');
    return { campo, desc: direcao === 'desc' };
  });

  protected direcaoDe(campo: string | undefined): 'ascending' | 'descending' | null {
    if (!campo || campo !== this.atual().campo) return null;
    return this.atual().desc ? 'descending' : 'ascending';
  }

  protected seta(campo: string): string {
    if (campo !== this.atual().campo) return '↕';
    return this.atual().desc ? '↓' : '↑';
  }

  /** Clicar na coluna atual inverte; clicar em outra começa crescente. */
  protected ordenar(campo: string): void {
    const inverter = campo === this.atual().campo && !this.atual().desc;
    this.ordemMudou.emit(`${campo},${inverter ? 'desc' : 'asc'}`);
  }
}

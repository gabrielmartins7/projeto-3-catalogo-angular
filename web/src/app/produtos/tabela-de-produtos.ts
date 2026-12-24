import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IdiomaService } from '../idioma/idioma-service';
import { Chave } from '../idioma/textos/pt-br';
import { Traduz } from '../idioma/traduz';
import { NOME_DA_CATEGORIA, ProdutoResumo } from './produto';

/** Uma coluna. Sem "campo", ela não ordena. O campo é o nome que a API aceita em ?ordem=. */
interface Coluna {
  titulo: Chave;
  campo?: string;
  numero?: boolean;
}

/** Mostra os produtos e avisa quando o usuário pede outra ordenação. */
@Component({
  selector: 'app-tabela-de-produtos',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, RouterLink, Traduz],
  template: `
    <table>
      <!-- caption: o título da tabela para o leitor de tela. Fica fora da vista, mas não do áudio. -->
      <caption class="so-leitor">
        {{
          'lista.legenda' | traduz
        }}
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
                  {{ coluna.titulo | traduz }}
                  <span aria-hidden="true">{{ seta(campo) }}</span>
                </button>
              } @else {
                {{ coluna.titulo | traduz }}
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
            <td>{{ nomeDaCategoria[produto.categoria] | traduz }}</td>
            <!--
              O último argumento dos pipes é o idioma do formato. Os do meio, undefined, mantêm o padrão.
              A moeda é fixa em BRL: traduzir a tela não converte reais em dólares.
              Preço 1499,9:  pt-BR "R$ 1.499,90"   en "R$1,499.90"   es "1.499,90 R$"
              Sem o 'R$' explícito, em espanhol sairia "1.499,90 BRL".
            -->
            <td class="numero">
              {{ produto.preco | currency: 'BRL' : 'R$' : undefined : idioma() }}
            </td>
            <td class="numero">{{ produto.estoque | number: undefined : idioma() }}</td>
            <td>{{ produto.criadoEm | date: 'mediumDate' : undefined : idioma() }}</td>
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

  protected readonly idioma = inject(IdiomaService).idioma;
  protected readonly nomeDaCategoria = NOME_DA_CATEGORIA;

  protected readonly colunas: Coluna[] = [
    { titulo: 'produto.nome', campo: 'nome' },
    { titulo: 'produto.sku' },
    { titulo: 'produto.categoria' },
    { titulo: 'produto.preco', campo: 'preco', numero: true },
    { titulo: 'produto.estoque', campo: 'estoque', numero: true },
    { titulo: 'produto.cadastro', campo: 'criadoEm' },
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

import { Component, DestroyRef, inject, input, linkedSignal, output } from '@angular/core';
import { Traduz } from '../idioma/traduz';
import { CATEGORIAS, FiltroDeProdutos, NOME_DA_CATEGORIA } from './produto';

/** Espera depois da última tecla antes de buscar. */
export const ESPERA_DA_BUSCA_MS = 300;

/**
 * Os campos de filtro. Não busca nada nem mexe na URL: recebe os valores atuais e AVISA o que mudou.
 * Assim, a tela tem uma fonte única da verdade (a URL), e este componente é fácil de testar.
 */
@Component({
  selector: 'app-filtros',
  imports: [Traduz],
  template: `
    <!-- role="search": o leitor de tela lista esta área como "busca". -->
    <form
      role="search"
      [attr.aria-label]="'filtros.titulo' | traduz"
      (submit)="$event.preventDefault()"
    >
      <div class="campo">
        <!-- for + id ligam o texto ao campo: clicar no rótulo foca o campo, e o leitor de tela o anuncia. -->
        <label for="busca">{{ 'filtros.buscar' | traduz }}</label>
        <input
          id="busca"
          type="search"
          [placeholder]="'filtros.dica' | traduz"
          maxlength="100"
          [value]="texto()"
          (input)="digitou(valorDe($event))"
        />
      </div>

      <div class="campo">
        <label for="categoria">{{ 'produto.categoria' | traduz }}</label>
        <select id="categoria" (change)="mudou.emit({ categoria: valorDe($event) })">
          <option value="" [selected]="!filtro().categoria">{{ 'filtros.todas' | traduz }}</option>
          @for (categoria of categorias; track categoria) {
            <option [value]="categoria" [selected]="filtro().categoria === categoria">
              {{ nomeDaCategoria[categoria] | traduz }}
            </option>
          }
        </select>
      </div>

      <!-- (change), e não (input): dispara ao sair do campo ou no Enter, e não a cada número digitado. -->
      <div class="campo">
        <label for="precoMin">{{ 'filtros.precoMin' | traduz }}</label>
        <input
          id="precoMin"
          type="number"
          min="0"
          step="0.01"
          [value]="filtro().precoMin ?? ''"
          [attr.aria-invalid]="erros()['precoMin'] ? true : null"
          [attr.aria-describedby]="erros()['precoMin'] ? 'erro-precoMin' : null"
          (change)="mudou.emit({ precoMin: valorDe($event) })"
        />
        @if (erros()['precoMin']; as erro) {
          <span class="erro" id="erro-precoMin">{{ erro }}</span>
        }
      </div>

      <div class="campo">
        <label for="precoMax">{{ 'filtros.precoMax' | traduz }}</label>
        <input
          id="precoMax"
          type="number"
          min="0"
          step="0.01"
          [value]="filtro().precoMax ?? ''"
          [attr.aria-invalid]="erros()['precoMax'] ? true : null"
          [attr.aria-describedby]="erros()['precoMax'] ? 'erro-precoMax' : null"
          (change)="mudou.emit({ precoMax: valorDe($event) })"
        />
        @if (erros()['precoMax']; as erro) {
          <span class="erro" id="erro-precoMax">{{ erro }}</span>
        }
      </div>

      <button type="button" (click)="limpar()">{{ 'filtros.limpar' | traduz }}</button>
    </form>
  `,
  styles: `
    form {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      gap: 1rem;
    }
    .campo {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      max-width: 14rem;
    }
    button {
      /* Alinha com os campos, que têm o rótulo em cima. */
      margin-top: 1.75rem;
    }
  `,
})
export class Filtros {
  readonly filtro = input.required<FiltroDeProdutos>();
  readonly erros = input<Record<string, string>>({});
  /** Só o que mudou. Exemplo: { categoria: 'CASA' }. Texto vazio quer dizer "remova este filtro". */
  readonly mudou = output<FiltroDeProdutos>();

  protected readonly categorias = CATEGORIAS;
  protected readonly nomeDaCategoria = NOME_DA_CATEGORIA;

  /** Temporizador da digitação. Definido = o usuário ainda está digitando. */
  private espera: ReturnType<typeof setTimeout> | undefined;

  /**
   * O texto do campo de busca. linkedSignal = signal que o usuário pode alterar, mas que se realinha
   * quando a origem (a URL) muda. É o que faz o campo acompanhar o botão Voltar do navegador.
   *
   * Duas exceções em que o texto do usuário é mantido:
   * - ele ainda está digitando: a resposta da busca anterior não pode apagar a letra nova;
   * - só muda o espaço no fim: a URL tem "mesa", ele digitou "mesa " e vai continuar com "com gaveta".
   */
  protected readonly texto = linkedSignal<string, string>({
    source: () => this.filtro().busca ?? '',
    computation: (daUrl, anterior) =>
      anterior && (this.espera !== undefined || anterior.value.trim() === daUrl)
        ? anterior.value
        : daUrl,
  });

  constructor() {
    // Saiu da tela no meio da digitação: cancela, senão a busca mudaria a URL da tela seguinte.
    inject(DestroyRef).onDestroy(() => clearTimeout(this.espera));
  }

  /**
   * Debounce: só busca 300 ms depois da ÚLTIMA tecla. Digitar "cafeteira" faz 1 busca, e não 9.
   */
  protected digitou(texto: string): void {
    this.texto.set(texto);
    clearTimeout(this.espera);
    this.espera = setTimeout(() => {
      this.espera = undefined;
      this.mudou.emit({ busca: texto.trim() });
    }, ESPERA_DA_BUSCA_MS);
  }

  protected limpar(): void {
    clearTimeout(this.espera);
    this.espera = undefined;
    this.texto.set('');
    this.mudou.emit({ busca: '', categoria: '', precoMin: '', precoMax: '' });
  }

  /** O template não aceita "as", então a conversão do tipo do evento fica aqui. */
  protected valorDe(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement).value;
  }
}

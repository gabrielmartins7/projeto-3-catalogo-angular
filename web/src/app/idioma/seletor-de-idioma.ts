import { Component, inject } from '@angular/core';
import { Idioma, IDIOMAS, IdiomaService } from './idioma-service';
import { Traduz } from './traduz';

/** A escolha do idioma, no topo da página. Sem bandeiras: bandeira é de país, e espanhol é de vinte. */
@Component({
  selector: 'app-seletor-de-idioma',
  imports: [Traduz],
  template: `
    <label for="idioma">{{ 'idioma.rotulo' | traduz }}</label>
    <select id="idioma" (change)="mudar($event)">
      @for (idioma of idiomas; track idioma.codigo) {
        <!-- lang na opção: o leitor de tela pronuncia "Español" em espanhol. -->
        <option
          [value]="idioma.codigo"
          [lang]="idioma.codigo"
          [selected]="idioma.codigo === idiomaService.idioma()"
        >
          {{ idioma.nome }}
        </option>
      }
    </select>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
  `,
})
export class SeletorDeIdioma {
  protected readonly idiomaService = inject(IdiomaService);
  protected readonly idiomas = IDIOMAS;

  protected mudar(evento: Event): void {
    // As opções saem de IDIOMAS, então o valor é sempre um Idioma. O "as" conta isso ao TypeScript.
    this.idiomaService.mudar((evento.target as HTMLSelectElement).value as Idioma);
  }
}

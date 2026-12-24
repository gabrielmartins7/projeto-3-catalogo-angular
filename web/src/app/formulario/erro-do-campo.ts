import { Component, computed, Directive, inject, input } from '@angular/core';
import { FieldTree, FORM_FIELD } from '@angular/forms/signals';
import { Traduz } from '../idioma/traduz';

/**
 * Mensagens de erro de um campo. Uso, logo depois do campo com id="nome":
 *   <app-erro-do-campo id="erro-nome" [campo]="formulario.nome" />
 *
 * Só aparece depois que o usuário SAIU do campo (touched) ou tentou salvar. Abrir um formulário vazio já
 * cheio de mensagens vermelhas só atrapalha.
 */
@Component({
  selector: 'app-erro-do-campo',
  imports: [Traduz],
  host: { class: 'erro' },
  template: `
    @if (campo()().touched()) {
      @for (erro of campo()().errors(); track $index) {
        <span>{{ erro.message ?? ('validacao.invalido' | traduz) }}</span>
      }
    }
  `,
  styles: `
    :host,
    span {
      display: block;
    }
  `,
})
export class ErroDoCampo {
  /**
   * Os parênteses em dobro de campo()() são normais: o primeiro lê o input; o segundo lê o estado do campo
   * (value, errors, touched...).
   */
  readonly campo = input.required<FieldTree<unknown>>();
}

/**
 * Liga cada campo à mensagem dele para o leitor de tela. Entra sozinha em todo campo com [formField] e id:
 * - aria-invalid: "este campo está com erro";
 * - aria-describedby: "a explicação está no elemento erro-<id>", lida junto com o nome do campo.
 *
 * Sem isto, a mensagem vermelha só existiria para quem enxerga.
 */
@Directive({
  selector: 'input[formField][id], select[formField][id], textarea[formField][id]',
  host: {
    '[attr.aria-invalid]': 'comErro() ? true : null',
    '[attr.aria-describedby]': "comErro() ? 'erro-' + id() : null",
  },
})
export class CampoAcessivel {
  readonly id = input.required<string>();
  private readonly formField = inject(FORM_FIELD);

  protected readonly comErro = computed(() => {
    const estado = this.formField.state();
    return estado.touched() && estado.errors().length > 0;
  });
}

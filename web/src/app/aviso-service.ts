import { Service, signal } from '@angular/core';

/**
 * Um aviso rápido que sobrevive à troca de tela. Exemplo: o formulário salva, volta para a lista, e é lá
 * que aparece "Chaleira salvo". Quem mostra é o App, que nunca é destruído.
 */
@Service()
export class AvisoService {
  private readonly texto = signal('');
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  /** asReadonly: os outros leem, mas só este serviço altera. */
  readonly atual = this.texto.asReadonly();

  mostrar(texto: string): void {
    clearTimeout(this.temporizador);
    this.texto.set(texto);
    this.temporizador = setTimeout(() => this.limpar(), 8000);
  }

  limpar(): void {
    clearTimeout(this.temporizador);
    this.texto.set('');
  }
}

import { computed, inject, Service, signal } from '@angular/core';
import { IdiomaService, Parametros } from './idioma/idioma-service';
import { Chave } from './idioma/textos/pt-br';

/**
 * Um aviso rápido que sobrevive à troca de tela. Exemplo: o formulário salva, volta para a lista, e é lá
 * que aparece "Chaleira: produto salvo.". Quem mostra é o App, que nunca é destruído.
 */
@Service()
export class AvisoService {
  private readonly idiomaService = inject(IdiomaService);
  private readonly aviso = signal<{ chave: Chave; parametros: Parametros } | undefined>(undefined);
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  /** O texto pronto, ou '' sem aviso. Guardar a chave, e não o texto, faz ele mudar com o idioma. */
  readonly atual = computed(() => {
    const aviso = this.aviso();
    return aviso ? this.idiomaService.traduzir(aviso.chave, aviso.parametros) : '';
  });

  /** Exemplo: mostrar('form.salvo', { nome: 'Chaleira' }) mostra "Chaleira: produto salvo." */
  mostrar(chave: Chave, parametros: Parametros = {}): void {
    clearTimeout(this.temporizador);
    this.aviso.set({ chave, parametros });
    this.temporizador = setTimeout(() => this.limpar(), 8000);
  }

  limpar(): void {
    clearTimeout(this.temporizador);
    this.aviso.set(undefined);
  }
}

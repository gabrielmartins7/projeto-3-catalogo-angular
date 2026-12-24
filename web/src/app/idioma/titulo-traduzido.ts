import { effect, inject, Service, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { IdiomaService } from './idioma-service';
import { Chave } from './textos/pt-br';

/**
 * Título da aba do navegador. Nas rotas, "title" guarda a CHAVE do texto ('titulo.produtos'). O roteador
 * chama updateTitle a cada navegação, e o effect refaz o título também quando só o idioma muda.
 */
@Service()
export class TituloTraduzido extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly idiomaService = inject(IdiomaService);
  private readonly chave = signal<Chave>('app.titulo');

  constructor() {
    super();
    effect(() => this.title.setTitle(this.idiomaService.traduzir(this.chave())));
  }

  override updateTitle(rota: RouterStateSnapshot): void {
    this.chave.set((this.buildTitle(rota) as Chave | undefined) ?? 'app.titulo');
  }
}

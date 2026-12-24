import { afterNextRender, DOCUMENT, inject, Injector, Service } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';

/**
 * Para usar num link que muda o conteúdo sem trocar de tela, como "Próxima":
 *   <a [routerLink]="[]" [state]="focarTitulo">
 * O roteador carrega este objeto junto da navegação, e o FocoService o lê na chegada.
 */
export const FOCAR_TITULO = { focarTitulo: true };

/**
 * Leva o foco ao título da tela quando ela muda.
 *
 * Num site comum, trocar de página recomeça a leitura do topo. Aqui o Angular só troca um pedaço da página:
 * o link clicado some, o foco cai no <body>, e quem usa leitor de tela não percebe que algo mudou. Com o foco
 * no <h2>, o leitor diz "Novo produto, título", e o próximo Tab já cai no primeiro campo.
 *
 * O <h2> precisa de tabindex="-1": aceita foco pelo código, mas não vira parada do Tab.
 */
@Service()
export class FocoService {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  constructor() {
    let caminhoAnterior: string | undefined;
    // takeUntilDestroyed: cancela a escuta sozinho quando o serviço morre.
    this.router.events.pipe(takeUntilDestroyed()).subscribe((evento) => {
      if (!(evento instanceof NavigationEnd)) return;
      // Sem a parte do "?": digitar na busca muda a URL, e o foco NÃO pode sair do campo de busca.
      const caminho = evento.urlAfterRedirects.split('?')[0];
      const primeiraVez = caminhoAnterior === undefined;
      const mudouDeTela = caminho !== caminhoAnterior;
      caminhoAnterior = caminho;
      const pedido = this.router.currentNavigation()?.extras.state?.['focarTitulo'];
      // Página recém-aberta: o navegador já começa do topo; mexer no foco pularia o cabeçalho.
      if (!primeiraVez && (mudouDeTela || pedido)) this.focarTitulo();
    });
  }

  /** Chame também quando o botão clicado vai SUMIR da tela, como "Tentar de novo". */
  focarTitulo(): void {
    // Espera a tela nova ser desenhada; antes disso, o <h2> ainda é o da tela anterior.
    afterNextRender(() => this.document.querySelector<HTMLElement>('main h2')?.focus(), {
      injector: this.injector,
    });
  }
}

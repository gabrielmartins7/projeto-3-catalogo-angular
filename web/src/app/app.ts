import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AvisoService } from './aviso-service';
import { FocoService } from './foco-service';
import { SeletorDeIdioma } from './idioma/seletor-de-idioma';
import { Traduz } from './idioma/traduz';
import { SaudeApi } from './saude-api';

/**
 * Componente raiz: a moldura da aplicação.
 *
 * Sem NgModule: cada componente declara em "imports" o que usa no template.
 * Sem changeDetection: OnPush já é o padrão no Angular 22.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SaudeApi, SeletorDeIdioma, Traduz],
  template: `
    <header>
      <h1>{{ 'app.titulo' | traduz }}</h1>
      <app-seletor-de-idioma />
    </header>
    <!-- main: marca o conteúdo principal; o leitor de tela pula direto para cá. -->
    <main>
      <!-- Sempre presente, mesmo vazio: o leitor de tela só anuncia mudanças numa área que já existia. -->
      <p role="status" class="aviso">{{ avisoService.atual() }}</p>
      <!-- A tela da rota atual entra logo depois desta marca. -->
      <router-outlet />
    </main>
    <footer>
      <app-saude-api />
    </footer>
  `,
  styles: `
    header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
    }
  `,
})
export class App {
  protected readonly avisoService = inject(AvisoService);

  constructor() {
    // Só injetar já basta: o serviço nasce aqui e passa a escutar as navegações.
    inject(FocoService);
  }
}

import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SaudeApi } from './saude-api';

/**
 * Componente raiz: a moldura da aplicação.
 *
 * Sem NgModule: cada componente declara em "imports" o que usa no template.
 * Sem changeDetection: OnPush já é o padrão no Angular 22.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SaudeApi],
  template: `
    <header>
      <h1>Catálogo de produtos</h1>
    </header>
    <!-- main: marca o conteúdo principal; o leitor de tela pula direto para cá. -->
    <main>
      <!-- A tela da rota atual entra logo depois desta marca. -->
      <router-outlet />
    </main>
    <footer>
      <app-saude-api />
    </footer>
  `,
})
export class App {}

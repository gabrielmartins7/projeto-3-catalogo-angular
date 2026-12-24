import { Routes } from '@angular/router';

export const routes: Routes = [
  // pathMatch 'full': só a raiz exata. Sem isso, '' casaria com o começo de qualquer endereço.
  { path: '', pathMatch: 'full', redirectTo: 'produtos' },
  {
    path: 'produtos',
    title: 'Produtos | Catálogo',
    // import() cria um arquivo separado, baixado só quando alguém abre esta rota (lazy loading).
    loadComponent: () => import('./produtos/lista-de-produtos').then((m) => m.ListaDeProdutos),
  },
  // 'novo' vem ANTES de ':id': a primeira rota que casa vence, e ':id' aceitaria "novo" como um id.
  {
    path: 'produtos/novo',
    title: 'Novo produto | Catálogo',
    loadComponent: () =>
      import('./produtos/formulario-de-produto').then((m) => m.FormularioDeProduto),
  },
  {
    path: 'produtos/:id',
    title: 'Editar produto | Catálogo',
    loadComponent: () =>
      import('./produtos/formulario-de-produto').then((m) => m.FormularioDeProduto),
  },
  // Endereço desconhecido volta para a lista. Tem que ser a última: a primeira rota que casa vence.
  { path: '**', redirectTo: 'produtos' },
];

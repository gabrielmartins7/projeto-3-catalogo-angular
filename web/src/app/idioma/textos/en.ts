import { Textos } from './pt-br';

/** Textos da tela em inglês. O tipo Textos obriga a ter todas as chaves do português. */
export const EN: Textos = {
  'app.titulo': 'Product catalog',
  'idioma.rotulo': 'Language',

  'titulo.produtos': 'Products | Catalog',
  'titulo.novo': 'New product | Catalog',
  'titulo.editar': 'Edit product | Catalog',

  'saude.verificando': 'Checking the API...',
  'saude.foraDoAr': 'API is down',
  'saude.noAr': 'API is up',
  'saude.comProblema': 'API has a problem',
  'saude.verificar': 'Check again',

  'comum.carregando': 'Loading...',
  'comum.tentarDeNovo': 'Try again',

  'categoria.ELETRONICOS': 'Electronics',
  'categoria.LIVROS': 'Books',
  'categoria.CASA': 'Home',
  'categoria.ESPORTE': 'Sports',
  'categoria.BRINQUEDOS': 'Toys',
  'categoria.BELEZA': 'Beauty',

  'produto.nome': 'Name',
  'produto.sku': 'SKU',
  'produto.categoria': 'Category',
  'produto.preco': 'Price',
  'produto.precoEmReais': 'Price (R$)',
  'produto.estoque': 'Stock',
  'produto.descricaoOpcional': 'Description (optional)',
  'produto.cadastro': 'Created',

  'lista.titulo': 'Products',
  'lista.novo': 'New product',
  'lista.legenda': 'Catalog products',
  // Inglês só tem singular e plural: one e other.
  'lista.total': {
    zero: 'No products found.',
    one: '{n} product found.',
    other: '{n} products found.',
  },
  'lista.paginaInexistente': 'This page no longer exists.',
  'lista.irParaPrimeira': 'Go to the first page',

  'filtros.titulo': 'Filter products',
  'filtros.buscar': 'Search',
  'filtros.dica': 'Name or SKU',
  'filtros.todas': 'All',
  'filtros.precoMin': 'Minimum price',
  'filtros.precoMax': 'Maximum price',
  'filtros.limpar': 'Clear filters',

  'paginador.titulo': 'Product pages',
  'paginador.anterior': 'Previous',
  'paginador.proxima': 'Next',
  'paginador.posicao': 'Page {atual} of {total}',

  'form.novo': 'New product',
  'form.editar': 'Edit product',
  'form.escolha': 'Choose',
  'form.salvar': 'Save',
  'form.salvando': 'Saving...',
  'form.cancelar': 'Cancel',
  'form.descartar': 'Discard my changes and load the current version',
  'form.salvo': '{nome}: product saved.',

  'validacao.sku': 'enter the SKU',
  'validacao.formatoDoSku': 'use 3 letters, a hyphen and 4 to 7 digits, like CAS-0001',
  'validacao.nome': 'enter the name',
  'validacao.maximo': 'use at most {maximo} characters',
  'validacao.categoria': 'choose the category',
  'validacao.preco': 'enter the price',
  'validacao.estoque': 'enter the stock',
  'validacao.negativo': 'cannot be negative',
  'validacao.invalido': 'invalid value',

  'erro.campos': 'Check the highlighted fields.',
  'erro.naoExiste': 'This product does not exist.',
  'erro.conflito': 'Someone else changed this product while you were editing. Nothing was saved.',
  'erro.servidor': 'Could not reach the server. Try again.',
};

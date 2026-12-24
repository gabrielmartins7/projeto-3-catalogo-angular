/**
 * Todos os textos da tela em português. Este arquivo é o MODELO: a lista de chaves válidas sai dele.
 * Texto novo entra aqui primeiro; aí o TypeScript obriga a traduzir em en.ts e es.ts.
 *
 * Dois formatos:
 *   'form.salvar': 'Salvar'                      texto simples
 *   'paginador.posicao': 'Página {atual} de ...'  {atual} é trocado pelo valor recebido
 *   'lista.total': { zero, one, many, other }     plural, escolhido pelo valor de {n}
 *
 * Traduza FRASES inteiras. Montar 'Página ' + n + ' de ' + total prende todos os idiomas à ordem das
 * palavras do português.
 */
export const PT_BR = {
  'app.titulo': 'Catálogo de produtos',
  'idioma.rotulo': 'Idioma',

  'titulo.produtos': 'Produtos | Catálogo',
  'titulo.novo': 'Novo produto | Catálogo',
  'titulo.editar': 'Editar produto | Catálogo',

  'saude.verificando': 'Verificando a API...',
  'saude.foraDoAr': 'API fora do ar',
  'saude.noAr': 'API no ar',
  'saude.comProblema': 'API com problema',
  'saude.verificar': 'Verificar de novo',

  'comum.carregando': 'Carregando...',
  'comum.tentarDeNovo': 'Tentar de novo',

  'categoria.ELETRONICOS': 'Eletrônicos',
  'categoria.LIVROS': 'Livros',
  'categoria.CASA': 'Casa',
  'categoria.ESPORTE': 'Esporte',
  'categoria.BRINQUEDOS': 'Brinquedos',
  'categoria.BELEZA': 'Beleza',

  'produto.nome': 'Nome',
  'produto.sku': 'SKU',
  'produto.categoria': 'Categoria',
  'produto.preco': 'Preço',
  'produto.precoEmReais': 'Preço (R$)',
  'produto.estoque': 'Estoque',
  'produto.descricaoOpcional': 'Descrição (opcional)',
  'produto.cadastro': 'Cadastro',

  'lista.titulo': 'Produtos',
  'lista.novo': 'Novo produto',
  'lista.legenda': 'Produtos do catálogo',
  // "many" existe em português e espanhol para milhões exatos: "1.000.000 DE produtos".
  'lista.total': {
    zero: 'Nenhum produto encontrado.',
    one: '{n} produto encontrado.',
    many: '{n} de produtos encontrados.',
    other: '{n} produtos encontrados.',
  },
  'lista.paginaInexistente': 'Esta página não existe mais.',
  'lista.irParaPrimeira': 'Ir para a primeira',

  'filtros.titulo': 'Filtrar produtos',
  'filtros.buscar': 'Buscar',
  'filtros.dica': 'Nome ou SKU',
  'filtros.todas': 'Todas',
  'filtros.precoMin': 'Preço mínimo',
  'filtros.precoMax': 'Preço máximo',
  'filtros.limpar': 'Limpar filtros',

  'paginador.titulo': 'Páginas de produtos',
  'paginador.anterior': 'Anterior',
  'paginador.proxima': 'Próxima',
  'paginador.posicao': 'Página {atual} de {total}',

  'form.novo': 'Novo produto',
  'form.editar': 'Editar produto',
  'form.escolha': 'Escolha',
  'form.salvar': 'Salvar',
  'form.salvando': 'Salvando...',
  'form.cancelar': 'Cancelar',
  'form.descartar': 'Descartar a minha edição e carregar a atual',
  'form.salvo': '{nome}: produto salvo.',

  'validacao.sku': 'informe o SKU',
  'validacao.formatoDoSku': 'use 3 letras, hífen e de 4 a 7 números, como CAS-0001',
  'validacao.nome': 'informe o nome',
  'validacao.maximo': 'use no máximo {maximo} caracteres',
  'validacao.categoria': 'escolha a categoria',
  'validacao.preco': 'informe o preço',
  'validacao.estoque': 'informe o estoque',
  'validacao.negativo': 'não pode ser negativo',
  'validacao.invalido': 'valor inválido',

  'erro.campos': 'Confira os campos destacados.',
  'erro.naoExiste': 'Este produto não existe.',
  'erro.conflito': 'Outra pessoa alterou este produto enquanto você editava. Nada foi salvo.',
  'erro.servidor': 'Não foi possível falar com o servidor. Tente de novo.',
};

/** As chaves que existem: 'app.titulo' | 'idioma.rotulo' | ... Chave digitada errada não compila. */
export type Chave = keyof typeof PT_BR;

/** Formas do plural. Cada idioma usa as que precisa; "other" serve de reserva para as outras. */
export interface Plural {
  zero?: string;
  one: string;
  many?: string;
  other: string;
}

/**
 * O que en.ts e es.ts têm que preencher: as MESMAS chaves, e plural onde o português tem plural.
 * Faltou uma, ou sobrou uma? O projeto não compila.
 */
export type Textos = {
  [chave in Chave]: (typeof PT_BR)[chave] extends string ? string : Plural;
};

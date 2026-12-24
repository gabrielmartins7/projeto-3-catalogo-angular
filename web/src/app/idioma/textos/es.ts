import { Textos } from './pt-br';

/** Textos da tela em espanhol. O tipo Textos obriga a ter todas as chaves do português. */
export const ES: Textos = {
  'app.titulo': 'Catálogo de productos',
  'idioma.rotulo': 'Idioma',

  'titulo.produtos': 'Productos | Catálogo',
  'titulo.novo': 'Nuevo producto | Catálogo',
  'titulo.editar': 'Editar producto | Catálogo',

  'saude.verificando': 'Comprobando la API...',
  'saude.foraDoAr': 'API fuera de servicio',
  'saude.noAr': 'API en funcionamiento',
  'saude.comProblema': 'API con problemas',
  'saude.verificar': 'Comprobar de nuevo',

  'comum.carregando': 'Cargando...',
  'comum.tentarDeNovo': 'Intentar de nuevo',

  'categoria.ELETRONICOS': 'Electrónica',
  'categoria.LIVROS': 'Libros',
  'categoria.CASA': 'Hogar',
  'categoria.ESPORTE': 'Deportes',
  'categoria.BRINQUEDOS': 'Juguetes',
  'categoria.BELEZA': 'Belleza',

  'produto.nome': 'Nombre',
  'produto.sku': 'SKU',
  'produto.categoria': 'Categoría',
  'produto.preco': 'Precio',
  'produto.precoEmReais': 'Precio (R$)',
  'produto.estoque': 'Existencias',
  'produto.descricaoOpcional': 'Descripción (opcional)',
  'produto.cadastro': 'Alta',

  'lista.titulo': 'Productos',
  'lista.novo': 'Nuevo producto',
  'lista.legenda': 'Productos del catálogo',
  'lista.total': {
    zero: 'Ningún producto encontrado.',
    one: '{n} producto encontrado.',
    many: '{n} de productos encontrados.',
    other: '{n} productos encontrados.',
  },
  'lista.paginaInexistente': 'Esta página ya no existe.',
  'lista.irParaPrimeira': 'Ir a la primera',

  'filtros.titulo': 'Filtrar productos',
  'filtros.buscar': 'Buscar',
  'filtros.dica': 'Nombre o SKU',
  'filtros.todas': 'Todas',
  'filtros.precoMin': 'Precio mínimo',
  'filtros.precoMax': 'Precio máximo',
  'filtros.limpar': 'Limpiar filtros',

  'paginador.titulo': 'Páginas de productos',
  'paginador.anterior': 'Anterior',
  'paginador.proxima': 'Siguiente',
  'paginador.posicao': 'Página {atual} de {total}',

  'form.novo': 'Nuevo producto',
  'form.editar': 'Editar producto',
  'form.escolha': 'Elija',
  'form.salvar': 'Guardar',
  'form.salvando': 'Guardando...',
  'form.cancelar': 'Cancelar',
  'form.descartar': 'Descartar mis cambios y cargar la versión actual',
  'form.salvo': '{nome}: producto guardado.',

  'validacao.sku': 'indique el SKU',
  'validacao.formatoDoSku': 'use 3 letras, guion y de 4 a 7 números, como CAS-0001',
  'validacao.nome': 'indique el nombre',
  'validacao.maximo': 'use como máximo {maximo} caracteres',
  'validacao.categoria': 'elija la categoría',
  'validacao.preco': 'indique el precio',
  'validacao.estoque': 'indique las existencias',
  'validacao.negativo': 'no puede ser negativo',
  'validacao.invalido': 'valor no válido',

  'erro.campos': 'Revise los campos marcados.',
  'erro.naoExiste': 'Este producto no existe.',
  'erro.conflito':
    'Otra persona modificó este producto mientras usted lo editaba. No se guardó nada.',
  'erro.servidor': 'No se pudo contactar con el servidor. Inténtelo de nuevo.',
};

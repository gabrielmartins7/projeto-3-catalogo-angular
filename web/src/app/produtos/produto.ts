import { Chave } from '../idioma/textos/pt-br';

/**
 * Formatos que a API devolve. São os mesmos records do Java (ProdutoResumo e Pagina).
 *
 * Interface só existe durante a compilação: ela NÃO confere o que chega pela rede. Se a API mudar um
 * nome, o TypeScript não avisa; quem pega é o teste de ponta a ponta (pasta e2e).
 */

/** "as const" transforma a lista em valores fixos, e o tipo Categoria sai dela: 'CASA' | 'LIVROS' | ... */
export const CATEGORIAS = [
  'ELETRONICOS',
  'LIVROS',
  'CASA',
  'ESPORTE',
  'BRINQUEDOS',
  'BELEZA',
] as const;
export type Categoria = (typeof CATEGORIAS)[number];

/**
 * Chave do texto de cada categoria; o template traduz com | traduz. Record<Categoria, ...> obriga a ter
 * TODAS as categorias: esquecer uma é erro de compilação.
 */
export const NOME_DA_CATEGORIA: Record<Categoria, Chave> = {
  ELETRONICOS: 'categoria.ELETRONICOS',
  LIVROS: 'categoria.LIVROS',
  CASA: 'categoria.CASA',
  ESPORTE: 'categoria.ESPORTE',
  BRINQUEDOS: 'categoria.BRINQUEDOS',
  BELEZA: 'categoria.BELEZA',
};

export interface ProdutoResumo {
  id: number;
  sku: string;
  nome: string;
  categoria: Categoria;
  preco: number;
  estoque: number;
  /** Data em UTC, como texto. Exemplo: "2026-11-01T07:45:00Z". O DatePipe converte para o fuso local. */
  criadoEm: string;
}

/** O produto completo, para a tela de edição. */
export interface ProdutoDetalhe extends ProdutoResumo {
  descricao: string | null;
  /** Volta para a API ao salvar. Se outra pessoa salvou antes, ela não bate, e a API responde 409. */
  versao: number;
}

/** O que o usuário pode alterar. */
export interface DadosDoProduto {
  nome: string;
  descricao: string;
  categoria: Categoria;
  preco: number;
  estoque: number;
}

export interface CadastroDeProduto extends DadosDoProduto {
  sku: string;
}

export interface EdicaoDeProduto extends DadosDoProduto {
  versao: number;
}

export interface Pagina<T> {
  itens: T[];
  /** Começa em 0. A tela mostra pagina + 1. */
  pagina: number;
  tamanho: number;
  total: number;
  totalPaginas: number;
}

/** Os filtros exatamente como estão na URL: texto, ou undefined quando ausente. */
export interface FiltroDeProdutos {
  busca?: string;
  categoria?: string;
  precoMin?: string;
  precoMax?: string;
  ordem?: string;
  pagina?: string;
}

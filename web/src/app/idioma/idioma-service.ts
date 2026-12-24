import { computed, DOCUMENT, effect, inject, Service, signal } from '@angular/core';
import { EN } from './textos/en';
import { ES } from './textos/es';
import { Chave, PT_BR, Textos } from './textos/pt-br';

/** Os idiomas da tela, cada um com o nome escrito NELE MESMO: quem procura inglês procura "English". */
export const IDIOMAS = [
  { codigo: 'pt-BR', nome: 'Português (Brasil)' },
  { codigo: 'en', nome: 'English' },
  { codigo: 'es', nome: 'Español' },
] as const;
export type Idioma = (typeof IDIOMAS)[number]['codigo'];

const TEXTOS: Record<Idioma, Textos> = { 'pt-BR': PT_BR, en: EN, es: ES };

/** Onde a escolha fica guardada no navegador. */
export const CHAVE_NO_NAVEGADOR = 'catalogo.idioma';

/** Valores para os marcadores do texto. Exemplo: { atual: 1, total: 50 } */
export type Parametros = Record<string, string | number>;

/**
 * O idioma atual e a tradução dos textos.
 *
 * O idioma é um signal. Quem traduz num template ou num computed passa a depender dele e, na troca, o
 * Angular redesenha sozinho: não há recarregamento, e o que está digitado no formulário continua lá.
 */
@Service()
export class IdiomaService {
  private readonly document = inject(DOCUMENT);
  private readonly escolhido = signal<Idioma>(idiomaInicial());

  readonly idioma = this.escolhido.asReadonly();

  /** Formatadores do idioma atual. Criar um Intl é caro; o computed os refaz só quando o idioma muda. */
  private readonly formatos = computed(() => ({
    numero: new Intl.NumberFormat(this.idioma(), { useGrouping: true }),
    plural: new Intl.PluralRules(this.idioma()),
  }));

  constructor() {
    // <html lang="en">: o leitor de tela escolhe a pronúncia por aqui. Sem isto, leria inglês com
    // sotaque brasileiro. O navegador também usa para oferecer (ou não) a tradução da página.
    effect(() => (this.document.documentElement.lang = this.idioma()));
  }

  mudar(idioma: Idioma): void {
    this.escolhido.set(idioma);
    try {
      localStorage.setItem(CHAVE_NO_NAVEGADOR, idioma);
    } catch {
      // Navegador com o armazenamento bloqueado: a troca vale até fechar a aba.
    }
  }

  /**
   * Exemplos, em português:
   *   traduzir('form.salvar')                              -> 'Salvar'
   *   traduzir('paginador.posicao', { atual: 2, total: 1500 }) -> 'Página 2 de 1.500'
   *   traduzir('lista.total', { n: 1 })                    -> '1 produto encontrado.'
   */
  traduzir(chave: Chave, parametros: Parametros = {}): string {
    const texto = TEXTOS[this.idioma()][chave];
    const { numero, plural } = this.formatos();
    let frase: string;
    if (typeof texto === 'string') {
      frase = texto;
    } else {
      const n = Number(parametros['n']);
      // PluralRules conhece a regra de cada idioma: devolve 'one', 'many', 'other'...
      const forma = n === 0 && texto.zero ? 'zero' : plural.select(n);
      frase = (texto as unknown as Record<string, string | undefined>)[forma] ?? texto.other;
    }
    // Troca {nome} pelo valor; números saem no formato do idioma. Marcador sem valor fica à vista: é defeito.
    return frase.replace(/\{(\w+)\}/g, (marcador, nome: string) => {
      const valor = parametros[nome];
      return typeof valor === 'number' ? numero.format(valor) : (valor ?? marcador);
    });
  }
}

/**
 * Nesta ordem: o que o usuário escolheu antes; o idioma do navegador; português.
 * Exemplo: navegador com ['fr-FR', 'es-AR', 'en'] e sem escolha guardada -> 'es'.
 */
function idiomaInicial(): Idioma {
  let guardado: string | null = null;
  try {
    guardado = localStorage.getItem(CHAVE_NO_NAVEGADOR);
  } catch {
    // Armazenamento bloqueado: segue com o idioma do navegador.
  }
  for (const preferido of [guardado, ...navigator.languages]) {
    // Compara só o começo: 'es-AR' e 'es-MX' usam o nosso 'es'; 'pt-PT' usa o 'pt-BR'.
    const lingua = preferido?.split('-')[0];
    const achado = IDIOMAS.find(({ codigo }) => codigo.split('-')[0] === lingua);
    if (achado) return achado.codigo;
  }
  return 'pt-BR';
}

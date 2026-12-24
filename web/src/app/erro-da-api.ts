import { HttpErrorResponse } from '@angular/common/http';
import { Chave } from './idioma/textos/pt-br';

/** Erro da API já interpretado para a tela. */
export interface ErroDaApi {
  /** Chave do texto; o template traduz com | traduz. Assim ela acompanha a troca de idioma. */
  mensagem: Chave;
  /** Mensagem por campo, já traduzida pela API (veja idioma-interceptor). Exemplo: { precoMax: 'deve ser maior ou igual ao preço mínimo' } */
  campos: Record<string, string>;
  /** Vale a pena repetir o mesmo pedido? Dado inválido continuaria inválido; servidor fora do ar, talvez não. */
  podeRepetir: boolean;
  /** 409: outra pessoa salvou o mesmo registro antes. */
  conflito: boolean;
}

/**
 * Traduz o erro HTTP para o que a tela precisa saber. Os status são os do nosso TratadorDeErros:
 * 400 com mensagens por campo, 404, 409, e o resto (API fora do ar, 500) com uma mensagem geral.
 */
export function lerErroDaApi(erro: unknown): ErroDaApi {
  const base = { campos: {}, podeRepetir: false, conflito: false };
  switch (erro instanceof HttpErrorResponse ? erro.status : 0) {
    case 400: {
      const campos = lerCampos((erro as HttpErrorResponse).error);
      return { ...base, campos, mensagem: 'erro.campos' };
    }
    case 404:
      return { ...base, mensagem: 'erro.naoExiste' };
    case 409:
      return {
        ...base,
        conflito: true,
        mensagem: 'erro.conflito',
      };
    default:
      return {
        ...base,
        podeRepetir: true,
        mensagem: 'erro.servidor',
      };
  }
}

/** "unknown" e não "any": obriga a conferir o formato antes de usar. */
function lerCampos(corpo: unknown): Record<string, string> {
  return typeof corpo === 'object' && corpo !== null && 'erros' in corpo
    ? (corpo.erros as Record<string, string>)
    : {};
}

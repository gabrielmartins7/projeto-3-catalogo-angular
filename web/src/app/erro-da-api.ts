import { HttpErrorResponse } from '@angular/common/http';

/** Erro da API já interpretado para a tela. */
export interface ErroDaApi {
  mensagem: string;
  /** Mensagem por campo. Exemplo: { precoMax: 'deve ser maior ou igual ao preço mínimo' } */
  campos: Record<string, string>;
  /** Vale a pena repetir o mesmo pedido? Dado inválido continuaria inválido; servidor fora do ar, talvez não. */
  podeRepetir: boolean;
}

/**
 * Traduz o erro HTTP. Dois casos:
 * - 400 no formato Problem Details do nosso TratadorDeErros: aproveita as mensagens por campo.
 * - Qualquer outro (API fora do ar, 500): mensagem geral. O detalhe técnico não ajuda o usuário.
 */
export function lerErroDaApi(erro: unknown): ErroDaApi {
  if (erro instanceof HttpErrorResponse && erro.status === 400) {
    // "unknown" e não "any": obriga a conferir o formato antes de usar.
    const corpo: unknown = erro.error;
    if (typeof corpo === 'object' && corpo !== null && 'erros' in corpo) {
      return {
        mensagem: 'Confira os campos destacados.',
        campos: corpo.erros as Record<string, string>,
        podeRepetir: false,
      };
    }
  }
  return {
    mensagem: 'Não foi possível falar com o servidor. Tente de novo.',
    campos: {},
    podeRepetir: true,
  };
}

package io.github.gabrielmartins7.catalogo.erro;

/**
 * Regra de negócio quebrada que a tela deve mostrar num campo específico.
 * Exemplo: {@code new CampoInvalidoException("precoMax", "preco.faixa")}.
 *
 * <p>Leva o CÓDIGO da mensagem, e não o texto: quem lança a exceção não sabe o idioma de quem vai ler. A
 * tradução acontece no fim do caminho, no {@link TratadorDeErros}.
 */
public class CampoInvalidoException extends RuntimeException {

	private final String campo;

	private final String codigo;

	public CampoInvalidoException(String campo, String codigo) {
		super(campo + ": " + codigo); // só para o log
		this.campo = campo;
		this.codigo = codigo;
	}

	public String getCampo() {
		return campo;
	}

	public String getCodigo() {
		return codigo;
	}

}

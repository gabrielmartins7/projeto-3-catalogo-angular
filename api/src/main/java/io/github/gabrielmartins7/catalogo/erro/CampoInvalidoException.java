package io.github.gabrielmartins7.catalogo.erro;

/**
 * Regra de negócio quebrada que a tela deve mostrar num campo específico.
 * Exemplo: {@code new CampoInvalidoException("precoMax", "deve ser maior ou igual ao preço mínimo")}.
 */
public class CampoInvalidoException extends RuntimeException {

	private final String campo;

	public CampoInvalidoException(String campo, String mensagem) {
		super(mensagem);
		this.campo = campo;
	}

	public String getCampo() {
		return campo;
	}

}

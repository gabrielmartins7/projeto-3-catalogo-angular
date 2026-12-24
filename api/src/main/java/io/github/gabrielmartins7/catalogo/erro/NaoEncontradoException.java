package io.github.gabrielmartins7.catalogo.erro;

/**
 * O recurso pedido não existe. Vira 404.
 * Exemplo: {@code new NaoEncontradoException("produto.naoEncontrado", 999L)}.
 */
public class NaoEncontradoException extends RuntimeException {

	private final String codigo;

	private final Object id;

	/** @param codigo código da mensagem em messages.properties; o id entra no lugar do {0} dela */
	public NaoEncontradoException(String codigo, Object id) {
		super(codigo + ": " + id); // só para o log
		this.codigo = codigo;
		this.id = id;
	}

	public String getCodigo() {
		return codigo;
	}

	public Object getId() {
		return id;
	}

}

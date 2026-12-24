package io.github.gabrielmartins7.catalogo.erro;

/** O recurso pedido não existe. Vira 404. */
public class NaoEncontradoException extends RuntimeException {

	public NaoEncontradoException(String mensagem) {
		super(mensagem);
	}

}

package io.github.gabrielmartins7.catalogo.produto;

import java.math.BigDecimal;

/** O que o cadastro e a edição têm em comum. Evita passar cinco parâmetros soltos para a entidade. */
interface DadosDoProduto {

	String nome();

	String descricao();

	Categoria categoria();

	BigDecimal preco();

	Integer estoque();

	/** "  Café  " vira "Café". Sem isto, "Café" e " Café" ficariam em pontos diferentes da lista. */
	static String limpar(String texto) {
		return texto == null ? null : texto.strip();
	}

	/** Igual ao limpar, mas texto vazio vira null: "sem descrição" tem uma forma só no banco. */
	static String limparOpcional(String texto) {
		return texto == null || texto.isBlank() ? null : texto.strip();
	}

}

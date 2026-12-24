package io.github.gabrielmartins7.catalogo.produto;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * O que a listagem devolve de cada produto. Exemplo:
 * <pre>
 * { "id": 11, "sku": "CAS-0002", "nome": "Café em grãos 1 kg", "categoria": "CASA",
 *   "preco": 74.50, "estoque": 80, "criadoEm": "2026-11-01T07:45:00Z" }
 * </pre>
 *
 * <p><b>Por que não devolver a entidade?</b> Porque ela é o desenho do banco, e o JSON é um contrato com a
 * tela. Separados, uma coluna nova não vaza sozinha, e renomear um campo no Java não quebra o front.
 * A descrição fica de fora: é longa, e a lista não a mostra.
 */
public record ProdutoResumo(Long id, String sku, String nome, Categoria categoria, BigDecimal preco,
		Integer estoque, Instant criadoEm) {

	static ProdutoResumo de(Produto produto) {
		return new ProdutoResumo(produto.getId(), produto.getSku(), produto.getNome(), produto.getCategoria(),
				produto.getPreco(), produto.getEstoque(), produto.getCriadoEm());
	}

}

package io.github.gabrielmartins7.catalogo.produto;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * O produto completo, para a tela de edição. Tem o que falta no {@link ProdutoResumo}: a descrição e a
 * versão, que a tela precisa devolver ao salvar.
 */
public record ProdutoDetalhe(Long id, String sku, String nome, String descricao, Categoria categoria,
		BigDecimal preco, Integer estoque, Instant criadoEm, Integer versao) {

	static ProdutoDetalhe de(Produto produto) {
		return new ProdutoDetalhe(produto.getId(), produto.getSku(), produto.getNome(), produto.getDescricao(),
				produto.getCategoria(), produto.getPreco(), produto.getEstoque(), produto.getCriadoEm(),
				produto.getVersao());
	}

}

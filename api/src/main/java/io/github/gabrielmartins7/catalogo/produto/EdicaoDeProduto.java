package io.github.gabrielmartins7.catalogo.produto;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/**
 * Corpo do PUT /api/produtos/{id}.
 *
 * <p>Diferenças para o {@link CadastroDeProduto}: não tem {@code sku}, porque ele identifica o produto na
 * loja e não muda depois de criado; e tem a {@code versao}.
 *
 * @param versao a que veio no GET. Diz ao servidor "editei a partir desta versão"
 */
public record EdicaoDeProduto(
		@NotBlank(message = "{nome.informe}")
		@Size(max = 120, message = "{texto.maximo}")
		String nome,

		@Size(max = 1000, message = "{texto.maximo}")
		String descricao,

		@NotNull(message = "{categoria.escolha}")
		Categoria categoria,

		@NotNull(message = "{preco.informe}")
		@PositiveOrZero(message = "{numero.negativo}")
		@Digits(integer = 8, fraction = 2, message = "{preco.casas}")
		BigDecimal preco,

		@NotNull(message = "{estoque.informe}")
		@PositiveOrZero(message = "{numero.negativo}")
		Integer estoque,

		// Obrigatória: se fosse opcional, bastaria esquecê-la para sobrescrever a edição de outra pessoa.
		@NotNull(message = "{versao.informe}")
		Integer versao) implements DadosDoProduto {

	public EdicaoDeProduto {
		nome = DadosDoProduto.limpar(nome);
		descricao = DadosDoProduto.limparOpcional(descricao);
	}

}

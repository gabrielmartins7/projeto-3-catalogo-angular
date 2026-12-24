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
		@NotBlank(message = "informe o nome")
		@Size(max = 120, message = "use no máximo 120 caracteres")
		String nome,

		@Size(max = 1000, message = "use no máximo 1000 caracteres")
		String descricao,

		@NotNull(message = "escolha a categoria")
		Categoria categoria,

		@NotNull(message = "informe o preço")
		@PositiveOrZero(message = "não pode ser negativo")
		@Digits(integer = 8, fraction = 2, message = "use até 8 dígitos e 2 casas decimais")
		BigDecimal preco,

		@NotNull(message = "informe o estoque")
		@PositiveOrZero(message = "não pode ser negativo")
		Integer estoque,

		// Obrigatória: se fosse opcional, bastaria esquecê-la para sobrescrever a edição de outra pessoa.
		@NotNull(message = "informe a versão recebida ao abrir o produto")
		Integer versao) implements DadosDoProduto {

	public EdicaoDeProduto {
		nome = DadosDoProduto.limpar(nome);
		descricao = DadosDoProduto.limparOpcional(descricao);
	}

}

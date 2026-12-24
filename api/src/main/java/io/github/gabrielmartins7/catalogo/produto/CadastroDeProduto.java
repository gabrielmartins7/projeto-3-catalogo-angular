package io.github.gabrielmartins7.catalogo.produto;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.Locale;

/**
 * Corpo do POST /api/produtos. Exemplo:
 * <pre>
 * { "sku": "CAS-0099", "nome": "Chaleira", "descricao": null,
 *   "categoria": "CASA", "preco": 89.90, "estoque": 5 }
 * </pre>
 *
 * <p>Os limites repetem os da tabela, de propósito. O banco é a última defesa, mas a mensagem dele é ruim
 * ("Data too long for column 'nome'"). Aqui o usuário recebe todos os erros de uma vez, cada um no seu campo.
 */
public record CadastroDeProduto(
		@NotNull(message = "informe o SKU")
		@Pattern(regexp = "[A-Z]{3}-\\d{4,7}", message = "use 3 letras, hífen e de 4 a 7 números, como CAS-0001")
		String sku,

		// NotBlank recusa null, "" e "   ". NotNull deixaria passar os dois últimos.
		@NotBlank(message = "informe o nome")
		@Size(max = 120, message = "use no máximo 120 caracteres")
		String nome,

		@Size(max = 1000, message = "use no máximo 1000 caracteres")
		String descricao,

		@NotNull(message = "escolha a categoria")
		Categoria categoria,

		// Digits espelha o DECIMAL(10,2). Sem ele, 19.999 seria arredondado pelo banco sem ninguém saber.
		@NotNull(message = "informe o preço")
		@PositiveOrZero(message = "não pode ser negativo")
		@Digits(integer = 8, fraction = 2, message = "use até 8 dígitos e 2 casas decimais")
		BigDecimal preco,

		// Integer, e não int: com int, um campo ausente viraria 0 em silêncio.
		@NotNull(message = "informe o estoque")
		@PositiveOrZero(message = "não pode ser negativo")
		Integer estoque) implements DadosDoProduto {

	/** Roda ANTES da validação, então "cas-0099 " é aceito como "CAS-0099". */
	public CadastroDeProduto {
		sku = sku == null ? null : sku.strip().toUpperCase(Locale.ROOT);
		nome = DadosDoProduto.limpar(nome);
		descricao = DadosDoProduto.limparOpcional(descricao);
	}

}

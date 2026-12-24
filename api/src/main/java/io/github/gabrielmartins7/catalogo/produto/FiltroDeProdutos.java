package io.github.gabrielmartins7.catalogo.produto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/**
 * Parâmetros da URL da listagem, já convertidos e validados. O Spring preenche pelo nome:
 * <pre>
 * GET /api/produtos?busca=cafe&amp;categoria=CASA&amp;precoMax=100&amp;ordem=preco,desc&amp;pagina=0&amp;tamanho=20
 * </pre>
 * Todos são opcionais. Parâmetro ausente chega como {@code null} e quer dizer "não filtre por isto".
 *
 * @param busca     parte do nome ou começo do SKU
 * @param categoria uma das constantes de {@link Categoria}
 * @param precoMin  inclusive: precoMin=50 traz também o que custa exatamente 50
 * @param precoMax  inclusive
 * @param ordem     campo e direção. Exemplos: "nome", "preco,desc"
 * @param pagina    começa em 0
 * @param tamanho   itens por página, de 1 a 100
 */
public record FiltroDeProdutos(
		@Size(max = 100, message = "use no máximo 100 caracteres")
		String busca,

		Categoria categoria,

		@PositiveOrZero(message = "não pode ser negativo")
		BigDecimal precoMin,

		@PositiveOrZero(message = "não pode ser negativo")
		BigDecimal precoMax,

		// LISTA DO QUE É PERMITIDO. Só estes campos ordenam. Se a API aceitasse qualquer nome:
		//  - ordem=descricao faria o banco ordenar um texto longo sem índice, travando com muitas linhas;
		//  - ordem=xyz viraria erro 500;
		//  - um campo interno futuro (ex.: custo) vazaria a posição dele pela ordem dos itens.
		@Pattern(regexp = "(nome|preco|estoque|criadoEm)(,(asc|desc))?",
				message = "use nome, preco, estoque ou criadoEm, com ,asc ou ,desc")
		String ordem,

		// O teto evita um deslocamento absurdo no banco. O custo de páginas distantes é assunto da etapa 3.
		@Min(value = 0, message = "começa em 0")
		@Max(value = 100_000, message = "vai até 100000")
		Integer pagina,

		// Sem o teto, tamanho=1000000 traria a tabela inteira para a memória e derrubaria a API.
		@Min(value = 1, message = "use de 1 a 100")
		@Max(value = 100, message = "use de 1 a 100")
		Integer tamanho) {

	/** Construtor compacto: roda antes de guardar os campos. Aqui entram os valores padrão. */
	public FiltroDeProdutos {
		if (ordem == null || ordem.isBlank()) {
			ordem = "nome,asc";
		}
		if (pagina == null) {
			pagina = 0;
		}
		if (tamanho == null) {
			tamanho = 20;
		}
	}

	/**
	 * Converte para o que o Spring Data entende. Exemplo: "preco,desc", página 2, tamanho 20 vira
	 * {@code ORDER BY preco DESC, id ASC LIMIT 40, 20}.
	 *
	 * <p><b>Por que o id no fim?</b> Desempate. Se 50 produtos custam 10,00, o banco pode devolvê-los numa
	 * ordem diferente a cada consulta: um produto apareceria na página 1 E na 2, e outro em nenhuma.
	 * Como o id não se repete, a ordem fica sempre a mesma.
	 */
	Pageable paginacao() {
		String[] partes = ordem.split(",");
		var direcao = partes.length == 2 ? Sort.Direction.fromString(partes[1]) : Sort.Direction.ASC;
		return PageRequest.of(pagina, tamanho, Sort.by(direcao, partes[0]).and(Sort.by("id")));
	}

}

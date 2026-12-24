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
 * @param busca     palavras do nome ou começo do SKU; veja {@link BuscaPorTexto}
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

		// O teto evita um deslocamento absurdo no banco. Para ir longe na lista, use a rolagem por cursor.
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

	/** Página e ordenação, no formato do Spring Data. Página 2 de 20 itens vira {@code LIMIT 40, 20}. */
	Pageable paginacao() {
		return PageRequest.of(pagina, tamanho, ordenacao());
	}

	/**
	 * Exemplo: "preco,desc" vira {@code ORDER BY preco DESC, id DESC}.
	 *
	 * <p><b>Por que o id no fim?</b> Desempate. Se 50 produtos custam 10,00, o banco pode devolvê-los numa
	 * ordem diferente a cada consulta: um produto apareceria na página 1 E na 2, e outro em nenhuma.
	 *
	 * <p><b>Por que o id segue a MESMA direção?</b> O índice guarda (preco, id), os dois crescentes, e o
	 * MySQL pode lê-lo de trás para a frente: preco DESC, id DESC. Já "preco DESC, id ASC" não é nenhuma das
	 * duas leituras. O índice seria ignorado e a tabela inteira ordenada: 400 ms em vez de 0,1 ms.
	 */
	Sort ordenacao() {
		var direcao = ordem.endsWith(",desc") ? Sort.Direction.DESC : Sort.Direction.ASC;
		return Sort.by(direcao, campoDaOrdem(), "id");
	}

	/** "preco,desc" devolve "preco". */
	String campoDaOrdem() {
		return ordem.split(",")[0];
	}

}

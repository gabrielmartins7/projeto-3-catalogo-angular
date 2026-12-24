package io.github.gabrielmartins7.catalogo.produto;

import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

/**
 * Transforma o {@link FiltroDeProdutos} em condições do WHERE.
 *
 * <p><b>O problema:</b> são 4 filtros opcionais, ou seja, 16 combinações. Um método por combinação
 * ({@code findByNomeAndCategoria...}) seria inviável, e montar o SQL juntando texto abriria a porta para
 * SQL injection.
 *
 * <p><b>A solução:</b> cada {@link Specification} é um pedaço do WHERE, e só entram os preenchidos.
 * Os valores viram parâmetros ({@code ?}), nunca texto dentro do SQL. Exemplo, com categoria e precoMax:
 * <pre>WHERE categoria = ? AND preco &lt;= ?</pre>
 */
final class FiltrosSql {

	/** Caractere que tira o significado especial de % e _ no LIKE. */
	private static final char ESCAPE = '!';

	private FiltrosSql() {
	}

	static Specification<Produto> de(FiltroDeProdutos filtro) {
		List<Specification<Produto>> condicoes = new ArrayList<>();

		if (filtro.busca() != null && !filtro.busca().isBlank()) {
			condicoes.add(nomeOuSku(filtro.busca().strip()));
		}
		if (filtro.categoria() != null) {
			condicoes.add((produto, consulta, cb) -> cb.equal(produto.get("categoria"), filtro.categoria()));
		}
		if (filtro.precoMin() != null) {
			condicoes.add((produto, consulta, cb) -> cb.greaterThanOrEqualTo(produto.get("preco"), filtro.precoMin()));
		}
		if (filtro.precoMax() != null) {
			condicoes.add((produto, consulta, cb) -> cb.lessThanOrEqualTo(produto.get("preco"), filtro.precoMax()));
		}

		// allOf junta tudo com AND. Lista vazia = sem WHERE, traz todos.
		return Specification.allOf(condicoes);
	}

	/**
	 * Exemplo: "cafe" vira {@code nome LIKE '%cafe%' OR sku LIKE 'cafe%'} e acha "Café em grãos" e
	 * "Cafeteira". Quem ignora o acento é a collation do MySQL, não o Java.
	 */
	private static Specification<Produto> nomeOuSku(String busca) {
		String texto = escapar(busca);
		return (produto, consulta, cb) -> cb.or(
				cb.like(produto.get("nome"), "%" + texto + "%", ESCAPE),
				cb.like(produto.get("sku"), texto + "%", ESCAPE));
	}

	/**
	 * No LIKE, % é "qualquer texto" e _ é "qualquer caractere". Sem escapar, buscar "100%" acharia também
	 * "1000 peças". Com o escape, vira {@code 100!%} e procura o % de verdade.
	 * O próprio ! é trocado primeiro, senão os ! postos nas linhas de baixo seriam escapados de novo.
	 */
	private static String escapar(String texto) {
		return texto.replace("!", "!!").replace("%", "!%").replace("_", "!_");
	}

}

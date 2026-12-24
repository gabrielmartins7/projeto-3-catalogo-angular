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

	private FiltrosSql() {
	}

	static Specification<Produto> de(FiltroDeProdutos filtro) {
		List<Specification<Produto>> condicoes = new ArrayList<>();

		if (filtro.busca() != null && !filtro.busca().isBlank()) {
			condicoes.add(BuscaPorTexto.de(filtro.busca().strip()));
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

}

package io.github.gabrielmartins7.catalogo.produto;

import java.util.Arrays;
import java.util.stream.Collectors;
import org.hibernate.query.criteria.HibernateCriteriaBuilder;
import org.springframework.data.jpa.domain.Specification;

/**
 * Decide como procurar o que o usuário digitou. Exemplos:
 * <pre>
 * "CAS-0001"      parece SKU       -> sku LIKE 'CAS-0001%'                       (índice uk_produto_sku)
 * "cafe italiana" tem palavras     -> MATCH(nome) AGAINST('+cafe* +italiana*')   (índice ft_produto_nome)
 * "TV"            palavra curta    -> nome LIKE 'TV%'                            (índice ix_produto_nome)
 * </pre>
 *
 * <p><b>Por que não um OR com tudo?</b> Na etapa 2 era {@code nome LIKE '%x%' OR sku LIKE 'x%'}. O MySQL
 * não consegue combinar os índices nesse OR e acabava lendo todas as linhas.
 */
final class BuscaPorTexto {

	/** Três letras, hífen e números (ou nenhum ainda). Exemplos: "CAS-0001", "cas-". */
	private static final String FORMATO_SKU = "[A-Za-z]{3}-\\d*";

	/** O índice de texto do InnoDB não guarda palavras com menos de 3 letras. */
	private static final int MENOR_PALAVRA = 3;

	/** Caractere que tira o significado especial de % e _ no LIKE. */
	private static final char ESCAPE = '!';

	private BuscaPorTexto() {
	}

	static Specification<Produto> de(String busca) {
		if (busca.matches(FORMATO_SKU)) {
			return comecaCom("sku", busca);
		}
		String palavras = palavras(busca);
		return palavras.isEmpty() ? comecaCom("nome", busca) : contemPalavras(palavras);
	}

	/**
	 * Monta a expressão do modo booleano: + é "obrigatória" e * é "começa com".
	 * Exemplo: "café em grãos!" vira {@code +café* +grãos*} ("em" é curta demais).
	 *
	 * <p>Separar por tudo que não é letra nem número também protege a consulta: os operadores que o usuário
	 * digitar (+ - * " ( ) @) somem aqui. Sem isso, buscar {@code "abc} com aspas soltas daria erro 500.
	 */
	static String palavras(String busca) {
		return Arrays.stream(busca.split("[^\\p{L}\\p{N}]+"))
				.filter(palavra -> palavra.length() >= MENOR_PALAVRA)
				.map(palavra -> "+" + palavra + "*")
				.collect(Collectors.joining(" "));
	}

	/**
	 * MATCH ... AGAINST só existe no MySQL, então o JPA não tem um método pronto. O {@code sql()} do
	 * Hibernate encaixa esse trecho no meio da consulta, e o texto continua indo como parâmetro.
	 * O MATCH devolve uma nota de relevância; maior que 0 quer dizer "achou".
	 */
	private static Specification<Produto> contemPalavras(String palavras) {
		return (produto, consulta, cb) -> {
			var hibernate = (HibernateCriteriaBuilder) cb;
			var nota = hibernate.sql("match(?) against (? in boolean mode)", Double.class,
					produto.get("nome"), hibernate.value(palavras));
			return cb.greaterThan(nota, 0.0);
		};
	}

	/** LIKE 'texto%': com o começo conhecido, o índice comum funciona. */
	private static Specification<Produto> comecaCom(String campo, String texto) {
		return (produto, consulta, cb) -> cb.like(produto.get(campo), escapar(texto) + "%", ESCAPE);
	}

	/**
	 * No LIKE, % é "qualquer texto" e _ é "qualquer caractere". Sem escapar, buscar "%" traria tudo.
	 * O próprio ! é trocado primeiro, senão os ! postos depois seriam escapados de novo.
	 */
	private static String escapar(String texto) {
		return texto.replace("!", "!!").replace("%", "!%").replace("_", "!_");
	}

}

package io.github.gabrielmartins7.catalogo.produto;

import java.util.List;
import org.springframework.data.domain.Page;

/**
 * Uma página de resultados. Exemplo, com 24 produtos e tamanho 10:
 * <pre>{ "itens": [ ...10 produtos... ], "pagina": 0, "tamanho": 10, "total": 24, "totalPaginas": 3 }</pre>
 *
 * <p><b>Por que não devolver o {@link Page} do Spring?</b> O JSON dele é detalhe interno e pode mudar de
 * uma versão para outra (o próprio Spring avisa disso no log). Este formato é nosso.
 *
 * <p><b>Page ou Slice?</b> O {@code Page} roda duas consultas: os itens e um {@code COUNT(*)} para o total.
 * O {@code Slice} roda só a primeira e sabe apenas se existe uma próxima página. Usamos Page porque a tela
 * vai mostrar "página 1 de 3". Com 1 milhão de linhas, esse COUNT leva cerca de 80 ms: hoje é a parte mais
 * cara da listagem. Quem não precisa do total usa a {@link Rolagem}.
 */
public record Pagina<T>(List<T> itens, int pagina, int tamanho, long total, int totalPaginas) {

	static <T> Pagina<T> de(Page<T> page) {
		return new Pagina<>(page.getContent(), page.getNumber(), page.getSize(), page.getTotalElements(),
				page.getTotalPages());
	}

}

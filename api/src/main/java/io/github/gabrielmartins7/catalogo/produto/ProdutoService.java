package io.github.gabrielmartins7.catalogo.produto;

import io.github.gabrielmartins7.catalogo.erro.CampoInvalidoException;
import org.springframework.data.domain.ScrollPosition;
import org.springframework.data.domain.Window;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Regras do catálogo. O controller cuida do HTTP; daqui para dentro ninguém sabe que existe HTTP. */
@Service
public class ProdutoService {

	private final ProdutoRepository produtos;

	ProdutoService(ProdutoRepository produtos) {
		this.produtos = produtos;
	}

	/**
	 * Lista uma página de produtos.
	 *
	 * <p>{@code readOnly = true}: o Hibernate não guarda cópia dos objetos para procurar mudanças no fim.
	 * Gasta menos memória e deixa claro que este método não grava nada.
	 */
	@Transactional(readOnly = true)
	public Pagina<ProdutoResumo> listar(FiltroDeProdutos filtro) {
		conferirFaixaDePreco(filtro);
		return Pagina.de(produtos.findAll(FiltrosSql.de(filtro), filtro.paginacao()).map(ProdutoResumo::de));
	}

	/**
	 * Lista "os próximos N depois deste ponto", sem número de página e sem total.
	 *
	 * <p>Na paginação comum, a página 45.000 vira {@code LIMIT 900000, 20}: o banco lê 900.020 linhas e joga
	 * 900.000 fora. Com cursor, a condição vai direto ao ponto, e a última página custa o mesmo que a primeira:
	 * <pre>WHERE nome &gt; ? OR (nome = ? AND id &gt; ?) ORDER BY nome, id LIMIT 20</pre>
	 *
	 * <p>Outra vantagem: se alguém cadastra um produto enquanto você rola, nada se repete nem é pulado.
	 * O preço: não dá para pular direto para a página 7.
	 *
	 * @param cursor o {@code proximo} da resposta anterior; null começa do início
	 */
	@Transactional(readOnly = true)
	public Rolagem<ProdutoResumo> rolar(FiltroDeProdutos filtro, String cursor) {
		conferirFaixaDePreco(filtro);
		ScrollPosition posicao = cursor == null || cursor.isBlank()
				? ScrollPosition.keyset()
				: Cursor.ler(cursor, filtro);

		// O Spring Data monta a condição do cursor sozinho, a partir da ordenação e da posição.
		Window<Produto> janela = produtos.findBy(FiltrosSql.de(filtro),
				consulta -> consulta.sortBy(filtro.ordenacao()).limit(filtro.tamanho()).scroll(posicao));

		String proximo = janela.hasNext() ? Cursor.depoisDe(janela.getContent().getLast(), filtro) : null;
		return new Rolagem<>(janela.map(ProdutoResumo::de).getContent(), proximo);
	}

	private static void conferirFaixaDePreco(FiltroDeProdutos filtro) {
		// Regra que envolve DOIS campos; as anotações do record validam um de cada vez.
		// Sem ela, min=100 e max=50 devolveria uma lista vazia, e o usuário acharia que não há produtos.
		if (filtro.precoMin() != null && filtro.precoMax() != null
				&& filtro.precoMin().compareTo(filtro.precoMax()) > 0) {
			throw new CampoInvalidoException("precoMax", "deve ser maior ou igual ao preço mínimo");
		}
	}

}

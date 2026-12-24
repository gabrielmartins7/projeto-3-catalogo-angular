package io.github.gabrielmartins7.catalogo.produto;

import io.github.gabrielmartins7.catalogo.erro.CampoInvalidoException;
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
		// Regra que envolve DOIS campos; as anotações do record validam um de cada vez.
		// Sem ela, min=100 e max=50 devolveria uma lista vazia, e o usuário acharia que não há produtos.
		if (filtro.precoMin() != null && filtro.precoMax() != null
				&& filtro.precoMin().compareTo(filtro.precoMax()) > 0) {
			throw new CampoInvalidoException("precoMax", "deve ser maior ou igual ao preço mínimo");
		}
		return Pagina.de(produtos.findAll(FiltrosSql.de(filtro), filtro.paginacao()).map(ProdutoResumo::de));
	}

}

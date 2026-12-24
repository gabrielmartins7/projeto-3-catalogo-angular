package io.github.gabrielmartins7.catalogo.produto;

import io.github.gabrielmartins7.catalogo.erro.CampoInvalidoException;
import io.github.gabrielmartins7.catalogo.erro.ConflitoDeVersaoException;
import io.github.gabrielmartins7.catalogo.erro.NaoEncontradoException;
import java.time.Clock;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.ScrollPosition;
import org.springframework.data.domain.Window;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Regras do catálogo. O controller cuida do HTTP; daqui para dentro ninguém sabe que existe HTTP. */
@Service
public class ProdutoService {

	private final ProdutoRepository produtoRepository;

	private final Clock clock;

	ProdutoService(ProdutoRepository produtoRepository, Clock clock) {
		this.produtoRepository = produtoRepository;
		this.clock = clock;
	}

	@Transactional(readOnly = true)
	public ProdutoDetalhe buscar(Long id) {
		return ProdutoDetalhe.de(encontrar(id));
	}

	/**
	 * Cadastra um produto.
	 *
	 * <p><b>Por que não perguntar antes se o SKU existe?</b> Porque entre a pergunta e o INSERT outra pessoa
	 * pode cadastrar o mesmo. O único juiz sem brecha é o índice único do banco: tentamos inserir e, se ele
	 * recusar, traduzimos a recusa para um erro no campo "sku".
	 */
	@Transactional
	public ProdutoDetalhe cadastrar(CadastroDeProduto cadastro) {
		try {
			// saveAndFlush envia o INSERT já. Com save, ele poderia sair só no commit, fora deste try.
			return ProdutoDetalhe.de(produtoRepository.saveAndFlush(new Produto(cadastro.sku(), cadastro, clock.instant())));
		}
		catch (DataIntegrityViolationException erro) {
			if (violou(erro, "uk_produto_sku")) {
				throw new CampoInvalidoException("sku", "já existe um produto com este SKU");
			}
			throw erro; // qualquer outra restrição é defeito nosso: melhor o 500 do que uma mensagem errada
		}
	}

	/**
	 * Edita um produto, recusando se alguém salvou depois que este usuário abriu a tela.
	 *
	 * <p>São DUAS verificações, para dois momentos:
	 * <pre>
	 * 1. Ana e Beto abrem o produto (versão 3). Ana salva (vira 4). Um minuto depois, Beto salva com versão 3.
	 *    O Hibernate acabou de ler a 4 do banco, então o &#64;Version não vê nada de errado.
	 *    Quem pega é a comparação abaixo: 3 != 4.
	 * 2. Ana e Beto salvam NO MESMO INSTANTE. As duas transações leem a 3 e passam na comparação.
	 *    Quem pega é o &#64;Version, no "WHERE versao = 3" do UPDATE: o segundo não encontra a linha.
	 * </pre>
	 */
	@Transactional
	public ProdutoDetalhe editar(Long id, EdicaoDeProduto edicao) {
		Produto produto = encontrar(id);
		if (!produto.getVersao().equals(edicao.versao())) {
			throw new ConflitoDeVersaoException();
		}
		produto.editar(edicao);
		// O UPDATE sairia sozinho no commit. O flush adianta, para a resposta já ter a versão nova.
		produtoRepository.flush();
		return ProdutoDetalhe.de(produto);
	}

	private Produto encontrar(Long id) {
		return produtoRepository.findById(id).orElseThrow(() -> new NaoEncontradoException("Nenhum produto com o id " + id));
	}

	/** O MySQL informa o nome com a tabela na frente: "produto.uk_produto_sku". */
	private static boolean violou(DataIntegrityViolationException erro, String restricao) {
		return erro.getCause() instanceof ConstraintViolationException causa
				&& causa.getConstraintName() != null
				&& causa.getConstraintName().endsWith(restricao);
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
		return Pagina.de(produtoRepository.findAll(FiltrosSql.de(filtro), filtro.paginacao()).map(ProdutoResumo::de));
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
		Window<Produto> janela = produtoRepository.findBy(FiltrosSql.de(filtro),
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

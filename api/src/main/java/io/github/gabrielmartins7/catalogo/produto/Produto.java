package io.github.gabrielmartins7.catalogo.produto;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Uma linha da tabela {@code produto}. O Hibernate liga os nomes sozinho: {@code criadoEm} é a coluna
 * {@code criado_em}.
 *
 * <p>Não tem setters. Um produto só muda pelo construtor (cadastro) ou pelo {@link #editar}, então dá para
 * saber, olhando dois lugares, tudo o que pode alterar um produto.
 */
@Entity
public class Produto {

	/** IDENTITY = quem gera o número é o AUTO_INCREMENT do MySQL. */
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private String sku;

	private String nome;

	private String descricao;

	/**
	 * STRING grava 'LIVROS'. O padrão do JPA (ORDINAL) gravaria a posição, 1: se alguém pusesse uma
	 * categoria nova no meio do enum, todos os produtos antigos mudariam de categoria sem aviso.
	 *
	 * <p>O {@code @JdbcTypeCode} avisa que a coluna é VARCHAR. Sem ele, no MySQL o Hibernate espera uma
	 * coluna do tipo ENUM, e a validação (ddl-auto=validate) impediria a aplicação de subir.
	 */
	@Enumerated(EnumType.STRING)
	@JdbcTypeCode(SqlTypes.VARCHAR)
	private Categoria categoria;

	/** BigDecimal é o par do DECIMAL: guarda 19.90 exato, sem erro de ponto flutuante. */
	private BigDecimal preco;

	private Integer estoque;

	/** Instant = um ponto exato no tempo, sem fuso. Quem converte para o horário local é a tela. */
	private Instant criadoEm;

	/**
	 * TRAVA OTIMISTA. O Hibernate soma 1 a cada alteração e confere a versão no próprio UPDATE:
	 * <pre>UPDATE produto SET ..., versao = 4 WHERE id = 11 AND versao = 3</pre>
	 * Se outra transação já salvou, a versão no banco é 4, nenhuma linha casa, e ele lança uma exceção em vez
	 * de apagar o trabalho do outro.
	 *
	 * <p>"Otimista" porque não tranca nada: aposta que o conflito é raro e só confere no fim. A pessimista
	 * ({@code SELECT ... FOR UPDATE}) deixaria o produto preso enquanto alguém toma café com a tela aberta.
	 */
	@Version
	private Integer versao;

	/** Exigido pelo JPA, que cria o objeto vazio e depois preenche. Protected: ninguém mais deve usar. */
	protected Produto() {
	}

	Produto(String sku, DadosDoProduto dados, Instant agora) {
		this.sku = sku;
		// A coluna guarda microssegundos, e o Java pode ter mais precisão. Cortando aqui, a resposta do
		// cadastro traz exatamente o mesmo horário que o GET vai trazer depois.
		this.criadoEm = agora.truncatedTo(ChronoUnit.MICROS);
		editar(dados);
	}

	/** Troca os dados editáveis. O SKU e a data de criação não mudam. */
	void editar(DadosDoProduto dados) {
		nome = dados.nome();
		descricao = dados.descricao();
		categoria = dados.categoria();
		// 10 vira 10.00, igual ao que o banco devolve. A validação já garantiu no máximo 2 casas.
		preco = dados.preco().setScale(2);
		estoque = dados.estoque();
	}

	public Long getId() {
		return id;
	}

	public String getSku() {
		return sku;
	}

	public String getNome() {
		return nome;
	}

	public String getDescricao() {
		return descricao;
	}

	public Categoria getCategoria() {
		return categoria;
	}

	public BigDecimal getPreco() {
		return preco;
	}

	public Integer getEstoque() {
		return estoque;
	}

	public Instant getCriadoEm() {
		return criadoEm;
	}

	public Integer getVersao() {
		return versao;
	}

}

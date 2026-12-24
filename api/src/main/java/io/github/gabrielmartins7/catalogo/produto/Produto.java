package io.github.gabrielmartins7.catalogo.produto;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import java.math.BigDecimal;
import java.time.Instant;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Uma linha da tabela {@code produto}. O Hibernate liga os nomes sozinho: {@code criadoEm} é a coluna
 * {@code criado_em}.
 *
 * <p>Por enquanto só tem getters, porque esta etapa só lê. O cadastro e a edição chegam na etapa 4.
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

	/** Exigido pelo JPA, que cria o objeto vazio e depois preenche. Protected: ninguém mais deve usar. */
	protected Produto() {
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

}

package io.github.gabrielmartins7.catalogo.produto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.github.gabrielmartins7.catalogo.TestcontainersConfiguration;
import java.net.URI;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.mysql.MySQLContainer;

/**
 * Garante que a listagem continue usando os índices.
 *
 * <p><b>Por que não medir o tempo?</b> Porque varia com a máquina, e o teste falharia ao acaso. O que não
 * varia é QUANTAS LINHAS o banco leu. Com 10.000 produtos, uma página de 20 deve ler perto de 20. Se ler
 * 10.000, o índice não foi usado: alguém o apagou, ou mudou a consulta de um jeito que ele não serve mais.
 *
 * <p>O MySQL anota isso no {@code performance_schema}, para cada formato de consulta. Assim, o teste avalia
 * o SQL que o Hibernate realmente gerou, e não uma cópia escrita à mão.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS) // permite @BeforeAll sem static, usando os campos injetados
class UsoDeIndicesTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Autowired
	private MySQLContainer mySQLContainer;

	/** Conexão de root, só do teste: o usuário comum não pode ler o performance_schema. */
	private JdbcTemplate jdbcTemplateRoot;

	@BeforeAll
	void prepararDezMilProdutos() {
		jdbcTemplateRoot = new JdbcTemplate(new DriverManagerDataSource(mySQLContainer.getJdbcUrl(), "root", mySQLContainer.getPassword()));
		jdbcTemplate.update("DELETE FROM produto");
		// 4 cópias da tabela de dígitos, combinadas: 10^4 = 10.000 linhas num comando só.
		jdbcTemplate.update("""
				INSERT INTO produto (sku, nome, categoria, preco, estoque, criado_em)
				WITH d AS (SELECT 0 n UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4
				           UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9),
				     x AS (SELECT a.n + b.n * 10 + c.n * 100 + e.n * 1000 AS n FROM d a, d b, d c, d e)
				SELECT CONCAT('GER-', n), CONCAT(IF(n % 1000 = 0, 'Violino ', 'Mesa '), CRC32(n)),
				       ELT(1 + n % 4, 'CASA', 'LIVROS', 'ESPORTE', 'BELEZA'), CRC32(CONCAT('p', n)) % 100000 / 100,
				       CRC32(CONCAT('e', n)) % 500, TIMESTAMP('2026-12-01') - INTERVAL n HOUR
				FROM x""");
		jdbcTemplateRoot.execute("ANALYZE TABLE " + mySQLContainer.getDatabaseName() + ".produto");
	}

	@AfterAll
	void limpar() {
		jdbcTemplate.update("DELETE FROM produto");
	}

	/** Cada linha: a URL e o máximo de linhas que a busca dos ITENS pode ler (o COUNT fica de fora). */
	@ParameterizedTest(name = "{0}")
	@CsvSource(delimiter = '|', textBlock = """
			/api/produtos                                          | 50
			/api/produtos?ordem=nome,desc                          | 50
			/api/produtos?ordem=preco,desc                         | 50
			/api/produtos?ordem=estoque,desc                       | 50
			/api/produtos?ordem=criadoEm,desc                      | 50
			/api/produtos?categoria=CASA                           | 50
			/api/produtos?categoria=CASA&ordem=preco,desc          | 50
			/api/produtos?categoria=CASA&precoMin=100&ordem=preco  | 50
			/api/produtos?busca=violino                            | 50
			/api/produtos?busca=GER-77                             | 200
			/api/produtos/rolagem?ordem=preco                      | 50
			""")
	void leSoAsLinhasNecessarias(String url, long maximo) throws Exception {
		assertThat(linhasLidas(url)).isPositive().isLessThanOrEqualTo(maximo);
	}

	/** O contraste: no fim da lista, o OFFSET lê quase tudo... e é por isso que a rolagem existe. */
	@ParameterizedTest
	@CsvSource({"/api/produtos?pagina=450, 9000"})
	void paginaDistanteLeTudoQueVemAntes(String url, long minimo) throws Exception {
		assertThat(linhasLidas(url)).isGreaterThanOrEqualTo(minimo);
	}

	private long linhasLidas(String url) throws Exception {
		jdbcTemplateRoot.execute("TRUNCATE TABLE performance_schema.events_statements_summary_by_digest"); // zera a contagem
		mockMvc.perform(get(URI.create(url))).andExpect(status().isOk());
		Long lidas = jdbcTemplateRoot.queryForObject("""
				SELECT SUM(sum_rows_examined) FROM performance_schema.events_statements_summary_by_digest
				WHERE schema_name = ? AND digest_text LIKE '%FROM `produto`%' AND digest_text LIKE '%LIMIT%'""",
				Long.class, mySQLContainer.getDatabaseName());
		return lidas == null ? 0 : lidas;
	}

}

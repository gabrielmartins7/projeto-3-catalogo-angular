package io.github.gabrielmartins7.catalogo.produto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import io.github.gabrielmartins7.catalogo.TestcontainersConfiguration;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

/** Testa GET /api/produtos/rolagem: a paginação por cursor. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class RolarProdutosApiTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	/** 23 produtos com valores REPETIDOS (só 3 preços, 3 estoques...), o caso difícil para um cursor. */
	@BeforeEach
	void prepararProdutos() {
		jdbcTemplate.update("DELETE FROM produto");
		for (int i = 0; i < 23; i++) {
			jdbcTemplate.update("INSERT INTO produto (sku, nome, categoria, preco, estoque, criado_em) "
							+ "VALUES (?, ?, 'CASA', ?, ?, ?)",
					"X-" + i, "Mesa | " + i % 3, 10 + i % 3, i % 3, "2026-12-0" + (1 + i % 3) + " 12:00:00.123456");
		}
	}

	private String rolar(String ordem, String cursor) throws Exception {
		return mockMvc.perform(get("/api/produtos/rolagem").param("ordem", ordem).param("tamanho", "5")
						.param("cursor", cursor))
				.andExpect(status().isOk())
				.andReturn().getResponse().getContentAsString();
	}

	/** Segue o cursor até acabar, em toda ordenação. Esperado: os 23, na mesma ordem do SQL. */
	@ParameterizedTest
	@ValueSource(strings = {"nome", "nome,desc", "preco", "preco,desc", "estoque", "estoque,desc", "criadoEm",
			"criadoEm,desc"})
	void percorreTudoSemRepetirNemPular(String ordem) throws Exception {
		List<Integer> vistos = new ArrayList<>();
		String cursor = "";
		int voltas = 0;
		while (cursor != null && voltas++ < 10) { // o limite evita laço infinito se o cursor não andar
			String json = rolar(ordem, cursor);
			vistos.addAll(JsonPath.<List<Integer>>read(json, "$.itens[*].id"));
			cursor = JsonPath.read(json, "$.proximo");
		}
		String coluna = ordem.split(",")[0].replace("criadoEm", "criado_em");
		String direcao = ordem.endsWith("desc") ? " DESC" : " ASC";
		assertThat(vistos).isEqualTo(jdbcTemplate.queryForList(
				"SELECT id FROM produto ORDER BY " + coluna + direcao + ", id" + direcao, Integer.class));
	}

	/** Produto novo no começo da lista, no meio da rolagem: a segunda leva não repete ninguém. */
	@Test
	void produtoNovoNoMeioDaRolagemNaoCausaRepeticao() throws Exception {
		String primeira = rolar("preco", "");
		jdbcTemplate.update("INSERT INTO produto (sku, nome, categoria, preco, estoque, criado_em) "
				+ "VALUES ('NOVO', 'Novo', 'CASA', 1, 1, '2026-12-01')");
		String segunda = rolar("preco", JsonPath.read(primeira, "$.proximo"));

		assertThat(JsonPath.<List<Integer>>read(segunda, "$.itens[*].id"))
				.hasSize(5)
				.doesNotContainAnyElementsOf(JsonPath.<List<Integer>>read(primeira, "$.itens[*].id"));
	}

	/** Lixo, e um cursor válido mas de outra ordenação ("preco|1|10", usado com ordem=nome). */
	@ParameterizedTest
	@ValueSource(strings = {"###", "YWJj", "cHJlY298MXwxMA"})
	void cursorInvalidoResponde400(String cursor) throws Exception {
		mockMvc.perform(get("/api/produtos/rolagem").param("ordem", "nome").param("cursor", cursor))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.erros.cursor").exists());
	}

}

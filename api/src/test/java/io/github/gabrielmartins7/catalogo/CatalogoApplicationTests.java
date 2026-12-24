package io.github.gabrielmartins7.catalogo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Testes da fundação: provam que a aplicação sobe e conversa com o MySQL certo.
 * Se um destes falhar, nem adianta olhar os outros.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class CatalogoApplicationTests {

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Autowired
	private MockMvc mockMvc;

	/** Cenário: pergunta a versão ao próprio banco. Esperado: algo como "9.7.4". */
	@Test
	void usaOMysqlLts() {
		assertThat(jdbcTemplate.queryForObject("SELECT VERSION()", String.class)).startsWith("9.7.");
	}

	/**
	 * Cenário: compara "Café" com "cafe" no banco. Esperado: iguais (1).
	 *
	 * <p>O padrão do MySQL é a collation {@code utf8mb4_0900_ai_ci}: ai = ignora acento, ci = ignora
	 * maiúscula. A busca de produtos (etapa 2) conta com isso: quem digita "cafe" tem que achar "Café".
	 */
	@Test
	void aComparacaoIgnoraAcentoEMaiuscula() {
		assertThat(jdbcTemplate.queryForObject("SELECT 'Café' = 'cafe'", Integer.class)).isEqualTo(1);
	}

	/** Cenário: a tela inicial consulta a saúde da API. Esperado: 200, com o banco UP. */
	@Test
	void healthMostraOBancoNoAr() throws Exception {
		mockMvc.perform(get("/actuator/health"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("UP"))
				.andExpect(jsonPath("$.components.db.status").value("UP"));
	}

}

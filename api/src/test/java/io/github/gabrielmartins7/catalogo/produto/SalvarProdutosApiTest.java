package io.github.gabrielmartins7.catalogo.produto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.aMapWithSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import io.github.gabrielmartins7.catalogo.TestcontainersConfiguration;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** Testa o cadastro (POST), a leitura de um produto (GET) e a edição (PUT). */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class SalvarProdutosApiTest {

	private static final String CHALEIRA = """
			{ "sku": "CAS-0099", "nome": "Chaleira", "descricao": "Inox", "categoria": "CASA",
			  "preco": 89.9, "estoque": 5 }""";

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@BeforeEach
	void limpar() {
		jdbcTemplate.update("DELETE FROM produto");
	}

	private ResultActions cadastrar(String json) throws Exception {
		return mockMvc.perform(post("/api/produtos").contentType(MediaType.APPLICATION_JSON).content(json));
	}

	private ResultActions editar(long id, String json) throws Exception {
		return mockMvc.perform(put("/api/produtos/" + id).contentType(MediaType.APPLICATION_JSON).content(json));
	}

	private long cadastrarChaleira() throws Exception {
		String json = cadastrar(CHALEIRA).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		return JsonPath.<Number>read(json, "$.id").longValue();
	}

	private static String edicao(String nome, int versao) {
		return """
				{ "nome": "%s", "categoria": "CASA", "preco": 95, "estoque": 4, "versao": %d }""".formatted(nome, versao);
	}

	/** 201, endereço no Location, e o GET nesse endereço devolve exatamente o mesmo JSON do cadastro. */
	@Test
	void cadastraEDevolveOEndereco() throws Exception {
		var resposta = cadastrar(CHALEIRA).andExpect(status().isCreated())
				.andExpect(jsonPath("$.sku").value("CAS-0099"))
				.andExpect(jsonPath("$.versao").value(0))
				.andExpect(jsonPath("$.criadoEm").exists())
				.andReturn().getResponse();

		String lido = mockMvc.perform(get(resposta.getHeader("Location"))).andExpect(status().isOk())
				.andReturn().getResponse().getContentAsString();
		assertThat(lido).isEqualTo(resposta.getContentAsString());
	}

	/** "  cas-0099 " e "  Chaleira  " são arrumados, e descrição em branco vira null. */
	@Test
	void arrumaEspacosEMaiusculas() throws Exception {
		cadastrar("""
				{ "sku": " cas-0099 ", "nome": "  Chaleira  ", "descricao": "   ", "categoria": "CASA",
				  "preco": 10, "estoque": 0 }""")
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.sku").value("CAS-0099"))
				.andExpect(jsonPath("$.nome").value("Chaleira"))
				.andExpect(jsonPath("$.descricao").isEmpty());
	}

	/** Tudo faltando: um erro em cada campo obrigatório, de uma vez só. A descrição é opcional. */
	@Test
	void corpoVazioApontaTodosOsObrigatorios() throws Exception {
		cadastrar("{}").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.erros", aMapWithSize(5)))
				.andExpect(jsonPath("$.erros.sku").value("informe o SKU"))
				.andExpect(jsonPath("$.erros.nome").value("informe o nome"))
				.andExpect(jsonPath("$.erros.categoria").value("escolha a categoria"))
				.andExpect(jsonPath("$.erros.preco").value("informe o preço"))
				.andExpect(jsonPath("$.erros.estoque").value("informe o estoque"));
	}

	/** Troca UM campo do JSON por um valor ruim. Esperado: 400 com erro só naquele campo, e nada gravado. */
	@ParameterizedTest(name = "{0} = {1}")
	@CsvSource(delimiter = '|', textBlock = """
			sku       | "CASA-1"  | use 3 letras, hífen e de 4 a 7 números, como CAS-0001
			nome      | "   "     | informe o nome
			categoria | "XYZ"     | valor inválido
			categoria | 0         | valor inválido
			preco     | -1        | não pode ser negativo
			preco     | 19.999    | use até 8 dígitos e 2 casas decimais
			preco     | 100000000 | use até 8 dígitos e 2 casas decimais
			preco     | "caro"    | valor inválido
			estoque   | -1        | não pode ser negativo
			estoque   | 1.5       | valor inválido
			""")
	void valorInvalidoApontaOCampo(String campo, String valor, String mensagem) throws Exception {
		String json = CHALEIRA.replaceFirst("\"" + campo + "\": (\"[^\"]*\"|[\\d.]+)", "\"" + campo + "\": " + valor);
		assertThat(json).isNotEqualTo(CHALEIRA); // garante que a troca aconteceu

		cadastrar(json).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.erros", aMapWithSize(1)))
				.andExpect(jsonPath("$.erros." + campo).value(mensagem));
		assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM produto", Integer.class)).isZero();
	}

	@Test
	void nomeLongoDemaisApontaOCampo() throws Exception {
		cadastrar(CHALEIRA.replace("Chaleira", "x".repeat(121))).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.erros.nome").value("use no máximo 120 caracteres"));
	}

	@ParameterizedTest
	@ValueSource(strings = {"", "{ \"nome\": ", "[]"})
	void jsonQuebradoResponde400(String corpo) throws Exception {
		cadastrar(corpo).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("O corpo da requisição não é um JSON válido"));
	}

	/** O índice único do banco vira um erro no campo sku. */
	@Test
	void skuRepetidoApontaOCampo() throws Exception {
		cadastrarChaleira();
		cadastrar(CHALEIRA).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.erros.sku").value("já existe um produto com este SKU"));
	}

	@Test
	void editaESobeAVersao() throws Exception {
		long id = cadastrarChaleira();
		editar(id, edicao("Chaleira elétrica", 0)).andExpect(status().isOk())
				.andExpect(jsonPath("$.nome").value("Chaleira elétrica"))
				.andExpect(jsonPath("$.preco").value(95.00))
				.andExpect(jsonPath("$.descricao").isEmpty()) // PUT troca tudo: não enviada = vazia
				.andExpect(jsonPath("$.sku").value("CAS-0099")) // não muda na edição
				.andExpect(jsonPath("$.versao").value(1));
	}

	/** Os dois abriram a versão 0. A Ana salva; o Beto, depois, recebe 409, e o dado da Ana continua lá. */
	@Test
	void quemSalvaPorUltimoNaoApagaOTrabalhoDoOutro() throws Exception {
		long id = cadastrarChaleira();
		editar(id, edicao("Edição da Ana", 0)).andExpect(status().isOk());
		editar(id, edicao("Edição do Beto", 0)).andExpect(status().isConflict())
				.andExpect(jsonPath("$.detail").value(
						"Outra pessoa alterou este registro. Recarregue e refaça a sua alteração."));
		mockMvc.perform(get("/api/produtos/" + id)).andExpect(jsonPath("$.nome").value("Edição da Ana"));
	}

	/**
	 * 8 pessoas salvam a versão 0 no mesmo instante, em 10 rodadas. Esperado, em cada uma: um 200 e sete 409.
	 * As rodadas existem porque a coincidência exata é questão de sorte. Aqui quem protege é o @Version.
	 */
	@Test
	void salvamentosSimultaneosSoUmVence() throws Exception {
		try (var executor = Executors.newFixedThreadPool(8)) {
			for (int rodada = 0; rodada < 10; rodada++) {
				limpar();
				long id = cadastrarChaleira();
				var largada = new CountDownLatch(1);
				List<Future<Integer>> respostas = new ArrayList<>();
				for (int pessoa = 0; pessoa < 8; pessoa++) {
					String json = edicao("Pessoa " + pessoa, 0);
					Callable<Integer> salvar = () -> {
						largada.await(); // todas esperam aqui...
						return editar(id, json).andReturn().getResponse().getStatus();
					};
					respostas.add(executor.submit(salvar));
				}
				largada.countDown(); // ...e saem juntas
				List<Integer> status = new ArrayList<>();
				for (var resposta : respostas) {
					status.add(resposta.get());
				}
				assertThat(status).containsOnly(200, 409).containsOnlyOnce(200);
			}
		}
	}

	@Test
	void edicaoSemVersaoERecusada() throws Exception {
		long id = cadastrarChaleira();
		editar(id, edicao("X", 0).replace(", \"versao\": 0", "")).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.erros.versao").exists());
	}

	@Test
	void produtoInexistenteResponde404() throws Exception {
		mockMvc.perform(get("/api/produtos/999999")).andExpect(status().isNotFound())
				.andExpect(jsonPath("$.detail").value("Nenhum produto com o id 999999"));
		editar(999999, edicao("X", 0)).andExpect(status().isNotFound());
		mockMvc.perform(get("/api/produtos/abc")).andExpect(status().isNotFound());
	}

	/** O mesmo erro em cada idioma. "fr" não tem tradução e cai no português; "en-US" usa o "en". */
	@ParameterizedTest
	@CsvSource(delimiter = '|', textBlock = """
			pt-BR | Dados inválidos  | use no máximo 120 caracteres | use até 8 dígitos e 2 casas decimais
			en-US | Invalid data     | use at most 120 characters   | use up to 8 digits and 2 decimal places
			es    | Datos no válidos | use como máximo 120 caracteres | use hasta 8 dígitos y 2 decimales
			fr    | Dados inválidos  | use no máximo 120 caracteres | use até 8 dígitos e 2 casas decimais
			""")
	void errosSaemNoIdiomaPedido(String idioma, String detalhe, String nome, String preco) throws Exception {
		String json = CHALEIRA.replace("Chaleira", "x".repeat(121)).replace("89.9", "19.999");
		mockMvc.perform(post("/api/produtos").header("Accept-Language", idioma)
						.contentType(MediaType.APPLICATION_JSON).content(json))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value(detalhe))
				.andExpect(jsonPath("$.erros.nome").value(nome))
				.andExpect(jsonPath("$.erros.preco").value(preco));
	}

	/** Mensagens que não vêm de anotação: a do service (SKU repetido) e a do 404. */
	@Test
	void errosDasRegrasTambemSaoTraduzidos() throws Exception {
		cadastrar(CHALEIRA);
		mockMvc.perform(post("/api/produtos").header("Accept-Language", "en")
						.contentType(MediaType.APPLICATION_JSON).content(CHALEIRA))
				.andExpect(jsonPath("$.erros.sku").value("a product with this SKU already exists"));
		mockMvc.perform(get("/api/produtos/999999").header("Accept-Language", "es"))
				.andExpect(jsonPath("$.detail").value("Ningún producto con el id 999999"));
	}

}

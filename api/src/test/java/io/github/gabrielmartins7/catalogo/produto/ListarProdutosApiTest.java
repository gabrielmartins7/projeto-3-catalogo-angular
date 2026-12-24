package io.github.gabrielmartins7.catalogo.produto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasSize;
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
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/**
 * Testa GET /api/produtos de ponta a ponta: URL, validação, SQL no MySQL real e JSON.
 *
 * <p>Os produtos são inseridos por SQL, e não pela API. Assim, um defeito no cadastro (etapa 4) não
 * derruba os testes da listagem.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class ListarProdutosApiTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	/** Todo teste começa com os mesmos 5 produtos, seja qual for a ordem em que o JUnit os rode. */
	@BeforeEach
	void prepararProdutos() {
		jdbcTemplate.update("DELETE FROM produto");
		inserir("CAS-1", "Café em grãos", "CASA", "74.50");
		inserir("CAS-2", "Cafeteira italiana", "CASA", "89.90");
		inserir("LIV-1", "Atlas ilustrado", "LIVROS", "129.00");
		inserir("BRI-1", "Quebra-cabeça 1000 peças", "BRINQUEDOS", "69.90");
		inserir("CAS-3", "Toalha 100% algodão", "CASA", "49.90");
	}

	private void inserir(String sku, String nome, String categoria, String preco) {
		jdbcTemplate.update("INSERT INTO produto (sku, nome, categoria, preco, estoque, criado_em) "
				+ "VALUES (?, ?, ?, ?, 10, '2026-12-01 12:00:00')", sku, nome, categoria, preco);
	}

	private ResultActions listar(String... parametros) throws Exception {
		var pedido = get("/api/produtos");
		for (int i = 0; i < parametros.length; i += 2) {
			pedido.param(parametros[i], parametros[i + 1]);
		}
		return mockMvc.perform(pedido);
	}

	/** Sem parâmetros: todos, em ordem alfabética, na primeira página de 20. */
	@Test
	void semFiltroTrazTudoPorNome() throws Exception {
		listar().andExpect(status().isOk())
				.andExpect(jsonPath("$.itens[*].sku", contains("LIV-1", "CAS-1", "CAS-2", "BRI-1", "CAS-3")))
				.andExpect(jsonPath("$.pagina").value(0))
				.andExpect(jsonPath("$.tamanho").value(20))
				.andExpect(jsonPath("$.total").value(5))
				.andExpect(jsonPath("$.totalPaginas").value(1));
	}

	/** O contrato com a tela: campos, formato da data em UTC e descrição de fora. */
	@Test
	void devolveOsCamposDoResumo() throws Exception {
		listar("busca", "LIV-1").andExpect(status().isOk())
				.andExpect(jsonPath("$.itens[0].nome").value("Atlas ilustrado"))
				.andExpect(jsonPath("$.itens[0].categoria").value("LIVROS"))
				.andExpect(jsonPath("$.itens[0].preco").value(129.00))
				.andExpect(jsonPath("$.itens[0].estoque").value(10))
				.andExpect(jsonPath("$.itens[0].criadoEm").value("2026-12-01T12:00:00Z"))
				.andExpect(jsonPath("$.itens[0].descricao").doesNotExist());
	}

	/** "CAFE" acha "Café em grãos" e "Cafeteira": ignora acento e maiúscula. */
	@Test
	void buscaIgnoraAcentoEMaiuscula() throws Exception {
		listar("busca", "CAFE").andExpect(jsonPath("$.itens[*].sku", contains("CAS-1", "CAS-2")));
	}

	/** O SKU casa pelo começo: "cas-" traz os três da casa. */
	@Test
	void buscaTambemPeloComecoDoSku() throws Exception {
		listar("busca", "cas-").andExpect(jsonPath("$.itens[*].sku", containsInAnyOrder("CAS-1", "CAS-2", "CAS-3")));
	}

	/** Todas as palavras são obrigatórias, em qualquer ordem, e cada uma casa pelo começo. */
	@Test
	void buscaExigeTodasAsPalavras() throws Exception {
		listar("busca", "ital cafe").andExpect(jsonPath("$.itens[*].sku", contains("CAS-2")));
		listar("busca", "cafe atlas").andExpect(jsonPath("$.total").value(0));
	}

	/** "com" está na lista de palavras ignoradas do InnoDB; a migração V3 desliga essa lista. */
	@Test
	void buscaAchaPalavraComumDoPortugues() throws Exception {
		inserir("CAS-4", "Mesa com gaveta", "CASA", "200.00");
		listar("busca", "mesa com gaveta").andExpect(jsonPath("$.itens[*].sku", contains("CAS-4")));
	}

	/** Palavra de 2 letras não entra no índice de texto: cai no "nome começa com". */
	@Test
	void buscaCurtaUsaOComecoDoNome() throws Exception {
		inserir("ELE-1", "TV 50 polegadas", "ELETRONICOS", "2500.00");
		listar("busca", "tv").andExpect(jsonPath("$.itens[*].sku", contains("ELE-1")));
	}

	/** Só símbolos: não pode virar curinga e trazer tudo. */
	@Test
	void porcentagemSozinhaNaoTrazTudo() throws Exception {
		listar("busca", "%").andExpect(status().isOk()).andExpect(jsonPath("$.total").value(0));
	}

	/** Operadores do índice de texto digitados pelo usuário não podem causar erro 500. */
	@ParameterizedTest
	@ValueSource(strings = {"\"cafe", "+cafe*", "-cafe", "(cafe", "cafe@", "~cafe<>", "cafe'"})
	void simbolosNaBuscaNaoQuebramAConsulta(String busca) throws Exception {
		listar("busca", busca).andExpect(status().isOk())
				.andExpect(jsonPath("$.itens[*].sku", contains("CAS-1", "CAS-2")));
	}

	/** Os filtros se somam com AND, e os limites de preço são inclusivos (74.50 e 89.90 entram). */
	@Test
	void combinaCategoriaEFaixaDePreco() throws Exception {
		listar("categoria", "CASA", "precoMin", "74.50", "precoMax", "89.90")
				.andExpect(jsonPath("$.itens[*].sku", contains("CAS-1", "CAS-2")))
				.andExpect(jsonPath("$.total").value(2));
	}

	@Test
	void ordenaPorPrecoDecrescente() throws Exception {
		listar("ordem", "preco,desc")
				.andExpect(jsonPath("$.itens[*].sku", contains("LIV-1", "CAS-2", "CAS-1", "BRI-1", "CAS-3")));
	}

	/** 5 produtos de 2 em 2: a terceira página tem 1 item, e o total continua 5. */
	@Test
	void ultimaPaginaVemIncompleta() throws Exception {
		listar("tamanho", "2", "pagina", "2")
				.andExpect(jsonPath("$.itens", hasSize(1)))
				.andExpect(jsonPath("$.total").value(5))
				.andExpect(jsonPath("$.totalPaginas").value(3));
	}

	/** Página além do fim não é erro: lista vazia, com o total certo para a tela se corrigir. */
	@Test
	void paginaAlemDoFimVemVazia() throws Exception {
		listar("pagina", "9").andExpect(status().isOk())
				.andExpect(jsonPath("$.itens", hasSize(0)))
				.andExpect(jsonPath("$.total").value(5));
	}

	/**
	 * 30 produtos com o MESMO preço, lidos de 7 em 7. Esperado: os 30, sem repetir nem faltar, e em ordem
	 * de id. A ordem de id é o que prova o desempate do {@code paginacao()}.
	 */
	@Test
	void precosIguaisNaoRepetemNemSomemEntrePaginas() throws Exception {
		jdbcTemplate.update("DELETE FROM produto");
		for (int i = 0; i < 30; i++) {
			inserir("X-" + i, "Produto " + (30 - i), "CASA", "10.00");
		}
		List<Integer> vistos = new ArrayList<>();
		for (int pagina = 0; pagina < 5; pagina++) {
			String json = listar("ordem", "preco", "tamanho", "7", "pagina", "" + pagina)
					.andReturn().getResponse().getContentAsString();
			vistos.addAll(JsonPath.<List<Integer>>read(json, "$.itens[*].id"));
		}
		assertThat(vistos).hasSize(30).doesNotHaveDuplicates().isSorted();
	}

	/** Cada linha é um teste: parâmetro errado -> 400 com a mensagem NO CAMPO certo. */
	@ParameterizedTest(name = "{0}={1} -> {2}")
	@CsvSource(delimiter = '|', textBlock = """
			tamanho   | 0              | use de 1 a 100
			tamanho   | 101            | use de 1 a 100
			pagina    | -1             | começa em 0
			precoMin  | -5             | não pode ser negativo
			precoMin  | abc            | valor inválido: abc
			categoria | XYZ            | valor inválido: XYZ
			ordem     | descricao      | use nome, preco, estoque ou criadoEm, com ,asc ou ,desc
			ordem     | preco;DROP     | use nome, preco, estoque ou criadoEm, com ,asc ou ,desc
			""")
	void parametroInvalidoResponde400NoCampo(String campo, String valor, String mensagem) throws Exception {
		listar(campo, valor).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("Dados inválidos"))
				.andExpect(jsonPath("$.erros." + campo).value(mensagem));
	}

	@Test
	void faixaDePrecoInvertidaResponde400() throws Exception {
		listar("precoMin", "100", "precoMax", "50").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.erros.precoMax").value("deve ser maior ou igual ao preço mínimo"));
	}

}
